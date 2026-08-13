import {
  DEFAULT_CLIENT,
  DEFAULT_COMPANY,
  DEFAULT_ITEMS,
  type CatalogItem,
  type Client,
  type Company,
  type Invoice,
  type InvoiceItem,
  type InvoiceLineInput,
  type InvoicePayload,
} from "./types";

const STORAGE_KEY = "invoice-gen-data-v1";

type Store = {
  company: Company;
  clients: Client[];
  items: CatalogItem[];
  invoices: Invoice[];
  invoiceItems: InvoiceItem[];
  nextClientId: number;
  nextItemId: number;
  nextInvoiceId: number;
  nextInvoiceItemId: number;
};

function nowIso() {
  return new Date().toISOString().slice(0, 19).replace("T", " ");
}

function createInitialStore(): Store {
  const stamp = nowIso();
  return {
    company: { ...DEFAULT_COMPANY },
    clients: [
      {
        id: 1,
        ...DEFAULT_CLIENT,
        created_at: stamp,
        updated_at: stamp,
      },
    ],
    items: DEFAULT_ITEMS.map((item, index) => ({
      id: index + 1,
      ...item,
      created_at: stamp,
      updated_at: stamp,
    })),
    invoices: [],
    invoiceItems: [],
    nextClientId: 2,
    nextItemId: DEFAULT_ITEMS.length + 1,
    nextInvoiceId: 1,
    nextInvoiceItemId: 1,
  };
}

function loadStore(): Store {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createInitialStore();
      saveStore(initial);
      return initial;
    }
    return JSON.parse(raw) as Store;
  } catch {
    const initial = createInitialStore();
    saveStore(initial);
    return initial;
  }
}

function saveStore(store: Store) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

function mutate<T>(fn: (store: Store) => T): T {
  const store = loadStore();
  const result = fn(store);
  saveStore(store);
  return result;
}

export function calcTotals(
  items: Array<{ quantity: number; unit_price: number }>,
  taxEnabled: boolean,
  taxRate: number,
) {
  const subtotal = items.reduce(
    (sum, item) => sum + Number(item.quantity) * Number(item.unit_price),
    0,
  );
  const taxAmount = taxEnabled ? subtotal * (Number(taxRate) / 100) : 0;
  return { subtotal, taxAmount, total: subtotal + taxAmount };
}

function withTotals(invoice: Invoice, items: InvoiceItem[]) {
  const totals = calcTotals(
    items,
    Boolean(invoice.tax_enabled),
    invoice.tax_rate,
  );
  return {
    ...invoice,
    items,
    item_count: items.length,
    ...totals,
  };
}

function upsertClient(
  store: Store,
  client: {
    name: string;
    address?: string;
    city?: string;
    phone?: string;
    email?: string;
    tax_id?: string;
  },
) {
  const name = client.name.trim();
  if (!name) return;

  const existing = store.clients.find(
    (row) => row.name.toLowerCase() === name.toLowerCase(),
  );
  const stamp = nowIso();
  if (existing) {
    existing.name = name;
    existing.address = client.address?.trim() || "";
    existing.city = client.city?.trim() || "";
    existing.phone = client.phone?.trim() || "";
    existing.email = client.email?.trim() || "";
    existing.tax_id = client.tax_id?.trim() || "";
    existing.updated_at = stamp;
    return;
  }

  store.clients.push({
    id: store.nextClientId++,
    name,
    address: client.address?.trim() || "",
    city: client.city?.trim() || "",
    phone: client.phone?.trim() || "",
    email: client.email?.trim() || "",
    tax_id: client.tax_id?.trim() || "",
    created_at: stamp,
    updated_at: stamp,
  });
}

function upsertCatalogItem(
  store: Store,
  item: { description: string; unit_price: number; unit: string },
) {
  const description = item.description.trim();
  if (!description) return;
  const exists = store.items.some(
    (row) => row.description.toLowerCase() === description.toLowerCase(),
  );
  if (exists) return;
  const stamp = nowIso();
  store.items.push({
    id: store.nextItemId++,
    description,
    unit_price: Number(item.unit_price) || 0,
    unit: item.unit?.trim() || "ea",
    created_at: stamp,
    updated_at: stamp,
  });
}

function replaceInvoiceItems(
  store: Store,
  invoiceId: number,
  lines: InvoiceLineInput[],
  saveToCatalog: boolean,
) {
  store.invoiceItems = store.invoiceItems.filter(
    (item) => item.invoice_id !== invoiceId,
  );
  lines.forEach((line, index) => {
    if (!line.description?.trim()) return;
    store.invoiceItems.push({
      id: store.nextInvoiceItemId++,
      invoice_id: invoiceId,
      description: line.description.trim(),
      quantity: Number(line.quantity) || 0,
      unit_price: Number(line.unit_price) || 0,
      unit: line.unit?.trim() || "ea",
      sort_order: index,
    });
    if (saveToCatalog) {
      upsertCatalogItem(store, {
        description: line.description,
        unit_price: Number(line.unit_price) || 0,
        unit: line.unit || "ea",
      });
    }
  });
}

export const api = {
  getCompany: async (): Promise<Company> => loadStore().company,

  saveCompany: async (payload: Partial<Company>): Promise<Company> =>
    mutate((store) => {
      store.company = {
        ...store.company,
        ...payload,
        tax_rate: Number(payload.tax_rate ?? store.company.tax_rate),
        next_invoice_number: Number(
          payload.next_invoice_number ?? store.company.next_invoice_number,
        ),
      };
      return { ...store.company };
    }),

  getItems: async (): Promise<CatalogItem[]> =>
    [...loadStore().items].sort((a, b) =>
      a.description.localeCompare(b.description),
    ),

  createItem: async (payload: {
    description: string;
    unit_price: number;
    unit: string;
  }): Promise<CatalogItem> =>
    mutate((store) => {
      if (!payload.description.trim()) {
        throw new Error("Description is required");
      }
      const stamp = nowIso();
      const item: CatalogItem = {
        id: store.nextItemId++,
        description: payload.description.trim(),
        unit_price: Number(payload.unit_price) || 0,
        unit: payload.unit?.trim() || "ea",
        created_at: stamp,
        updated_at: stamp,
      };
      store.items.push(item);
      return item;
    }),

  updateItem: async (
    id: number,
    payload: { description: string; unit_price: number; unit: string },
  ): Promise<CatalogItem> =>
    mutate((store) => {
      const item = store.items.find((row) => row.id === id);
      if (!item) throw new Error("Item not found");
      if (!payload.description.trim()) {
        throw new Error("Description is required");
      }
      item.description = payload.description.trim();
      item.unit_price = Number(payload.unit_price) || 0;
      item.unit = payload.unit?.trim() || "ea";
      item.updated_at = nowIso();
      return { ...item };
    }),

  deleteItem: async (id: number): Promise<void> => {
    mutate((store) => {
      store.items = store.items.filter((row) => row.id !== id);
    });
  },

  getClients: async (): Promise<Client[]> =>
    [...loadStore().clients].sort((a, b) => a.name.localeCompare(b.name)),

  createClient: async (payload: {
    name: string;
    address: string;
    city: string;
    phone: string;
    email: string;
    tax_id: string;
  }): Promise<Client> =>
    mutate((store) => {
      if (!payload.name.trim()) throw new Error("Client name is required");
      const stamp = nowIso();
      const existing = store.clients.find(
        (row) => row.name.toLowerCase() === payload.name.trim().toLowerCase(),
      );
      if (existing) {
        existing.name = payload.name.trim();
        existing.address = payload.address.trim();
        existing.city = payload.city.trim();
        existing.phone = payload.phone.trim();
        existing.email = payload.email.trim();
        existing.tax_id = payload.tax_id.trim();
        existing.updated_at = stamp;
        return { ...existing };
      }
      const client: Client = {
        id: store.nextClientId++,
        name: payload.name.trim(),
        address: payload.address.trim(),
        city: payload.city.trim(),
        phone: payload.phone.trim(),
        email: payload.email.trim(),
        tax_id: payload.tax_id.trim(),
        created_at: stamp,
        updated_at: stamp,
      };
      store.clients.push(client);
      return client;
    }),

  updateClient: async (
    id: number,
    payload: {
      name: string;
      address: string;
      city: string;
      phone: string;
      email: string;
      tax_id: string;
    },
  ): Promise<Client> =>
    mutate((store) => {
      const client = store.clients.find((row) => row.id === id);
      if (!client) throw new Error("Client not found");
      if (!payload.name.trim()) throw new Error("Client name is required");
      client.name = payload.name.trim();
      client.address = payload.address.trim();
      client.city = payload.city.trim();
      client.phone = payload.phone.trim();
      client.email = payload.email.trim();
      client.tax_id = payload.tax_id.trim();
      client.updated_at = nowIso();
      return { ...client };
    }),

  deleteClient: async (id: number): Promise<void> => {
    mutate((store) => {
      store.clients = store.clients.filter((row) => row.id !== id);
    });
  },

  getInvoices: async (): Promise<Invoice[]> => {
    const store = loadStore();
    return store.invoices
      .map((invoice) => {
        const items = store.invoiceItems
          .filter((item) => item.invoice_id === invoice.id)
          .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);
        return withTotals(invoice, items);
      })
      .sort((a, b) => b.id - a.id);
  },

  getInvoice: async (id: number): Promise<Invoice> => {
    const store = loadStore();
    const invoice = store.invoices.find((row) => row.id === id);
    if (!invoice) throw new Error("Invoice not found");
    const items = store.invoiceItems
      .filter((item) => item.invoice_id === invoice.id)
      .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);
    return withTotals(invoice, items);
  },

  createInvoice: async (payload: InvoicePayload): Promise<Invoice> =>
    mutate((store) => {
      if (payload.save_client && payload.client_name.trim()) {
        upsertClient(store, {
          name: payload.client_name,
          address: payload.client_address,
          city: payload.client_city,
          phone: payload.client_phone,
          email: payload.client_email,
          tax_id: payload.client_tax_id,
        });
      }

      const number = `${store.company.invoice_prefix}${String(
        store.company.next_invoice_number,
      ).padStart(4, "0")}`;
      const stamp = nowIso();
      const invoice: Invoice = {
        id: store.nextInvoiceId++,
        number,
        client_name: payload.client_name.trim(),
        client_address: payload.client_address.trim(),
        client_city: payload.client_city.trim(),
        client_phone: payload.client_phone.trim(),
        client_email: payload.client_email.trim(),
        client_tax_id: payload.client_tax_id.trim(),
        reference_number: payload.reference_number.trim(),
        issue_date: payload.issue_date || stamp.slice(0, 10),
        due_date: payload.due_date || "",
        tax_enabled: payload.tax_enabled ? 1 : 0,
        tax_rate: Number(payload.tax_rate) || 0,
        tax_label: payload.tax_label || store.company.tax_label || "Tax",
        notes: payload.notes ?? store.company.notes_default ?? "",
        status: payload.status || "draft",
        created_at: stamp,
        updated_at: stamp,
      };
      store.invoices.push(invoice);
      replaceInvoiceItems(
        store,
        invoice.id,
        payload.items,
        payload.save_items_to_catalog,
      );
      store.company.next_invoice_number += 1;

      const items = store.invoiceItems
        .filter((item) => item.invoice_id === invoice.id)
        .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);
      return withTotals(invoice, items);
    }),

  updateInvoice: async (
    id: number,
    payload: InvoicePayload,
  ): Promise<Invoice> =>
    mutate((store) => {
      const invoice = store.invoices.find((row) => row.id === id);
      if (!invoice) throw new Error("Invoice not found");

      if (payload.save_client && payload.client_name.trim()) {
        upsertClient(store, {
          name: payload.client_name,
          address: payload.client_address,
          city: payload.client_city,
          phone: payload.client_phone,
          email: payload.client_email,
          tax_id: payload.client_tax_id,
        });
      }

      invoice.client_name = payload.client_name.trim();
      invoice.client_address = payload.client_address.trim();
      invoice.client_city = payload.client_city.trim();
      invoice.client_phone = payload.client_phone.trim();
      invoice.client_email = payload.client_email.trim();
      invoice.client_tax_id = payload.client_tax_id.trim();
      invoice.reference_number = payload.reference_number.trim();
      invoice.issue_date = payload.issue_date;
      invoice.due_date = payload.due_date || "";
      invoice.tax_enabled = payload.tax_enabled ? 1 : 0;
      invoice.tax_rate = Number(payload.tax_rate) || 0;
      invoice.tax_label = payload.tax_label || "Tax";
      invoice.notes = payload.notes || "";
      invoice.status = payload.status || "draft";
      invoice.updated_at = nowIso();

      replaceInvoiceItems(
        store,
        invoice.id,
        payload.items,
        payload.save_items_to_catalog,
      );

      const items = store.invoiceItems
        .filter((item) => item.invoice_id === invoice.id)
        .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);
      return withTotals(invoice, items);
    }),

  deleteInvoice: async (id: number): Promise<void> => {
    mutate((store) => {
      store.invoices = store.invoices.filter((row) => row.id !== id);
      store.invoiceItems = store.invoiceItems.filter(
        (item) => item.invoice_id !== id,
      );
    });
  },
};

export function formatMoney(value: number, currency = "USD") {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
  }).format(Number(value) || 0);
}
