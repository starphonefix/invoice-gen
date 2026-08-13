export type Company = {
  name: string;
  legal_name: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  phone: string;
  email: string;
  website: string;
  tax_id: string;
  tax_rate: number;
  tax_label: string;
  currency: string;
  invoice_prefix: string;
  next_invoice_number: number;
  notes_default: string;
};

export type CatalogItem = {
  id: number;
  description: string;
  unit_price: number;
  unit: string;
  created_at: string;
  updated_at: string;
};

export type Client = {
  id: number;
  name: string;
  address: string;
  city: string;
  phone: string;
  email: string;
  tax_id: string;
  created_at: string;
  updated_at: string;
};

export type ClientInput = {
  name: string;
  address: string;
  city: string;
  phone: string;
  email: string;
  tax_id: string;
};

export type InvoiceLineInput = {
  description: string;
  quantity: number;
  unit_price: number;
  unit: string;
};

export type InvoiceItem = InvoiceLineInput & {
  id: number;
  invoice_id: number;
  sort_order: number;
};

export type Invoice = {
  id: number;
  number: string;
  client_name: string;
  client_address: string;
  client_city: string;
  client_phone: string;
  client_email: string;
  client_tax_id: string;
  reference_number: string;
  issue_date: string;
  due_date: string;
  tax_enabled: number;
  tax_rate: number;
  tax_label: string;
  notes: string;
  status: string;
  created_at: string;
  updated_at: string;
  items?: InvoiceItem[];
  subtotal?: number;
  taxAmount?: number;
  total?: number;
  item_count?: number;
};

export type InvoicePayload = {
  client_name: string;
  client_address: string;
  client_city: string;
  client_phone: string;
  client_email: string;
  client_tax_id: string;
  reference_number: string;
  issue_date: string;
  due_date: string;
  tax_enabled: boolean;
  tax_rate: number;
  tax_label: string;
  notes: string;
  status: string;
  items: InvoiceLineInput[];
  save_items_to_catalog: boolean;
  save_client: boolean;
};

/** Defaults from INV-0003 sender */
export const DEFAULT_COMPANY: Company = {
  name: "Diango Efrain Atanes Galardis",
  legal_name: "",
  address: "4240 W 10TH LN",
  city: "Hialeah",
  state: "Florida",
  zip: "33012",
  phone: "7865545704",
  email: "atanes32@gmail.com",
  website: "",
  tax_id: "",
  tax_rate: 0,
  tax_label: "Tax",
  currency: "USD",
  invoice_prefix: "INV-",
  next_invoice_number: 1,
  notes_default: "",
};

export const DEFAULT_CLIENT: Omit<Client, "id" | "created_at" | "updated_at"> = {
  name: "Sciens Logistics",
  address: "740 S Powerline Road. Suite E",
  city: "Deerfield Beach FL 33442",
  phone: "",
  email: "payables@scienslogistics.com",
  tax_id: "",
};

export const DEFAULT_ITEMS: Array<
  Omit<CatalogItem, "id" | "created_at" | "updated_at">
> = [
  { description: "Uber", unit_price: 11.95, unit: "ea" },
  { description: "Parking", unit_price: 37, unit: "ea" },
];
