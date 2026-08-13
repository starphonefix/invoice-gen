import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  api,
  calcTotals,
  formatMoney,
  type CatalogItem,
  type Client,
  type Company,
  type InvoiceLineInput,
  type InvoicePayload,
} from "../api";
import {
  DATA_TABLE_CLASS,
  DATA_TABLE_TD,
  DATA_TABLE_TH,
} from "../components/DataTable";

const emptyLine = (): InvoiceLineInput => ({
  description: "",
  quantity: 1,
  unit_price: 0,
  unit: "ea",
});

export function InvoiceEditorPage() {
  const { id } = useParams();
  const isNew = !id || id === "new";
  const navigate = useNavigate();

  const [company, setCompany] = useState<Company | null>(null);
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  const [clientName, setClientName] = useState("");
  const [clientAddress, setClientAddress] = useState("");
  const [clientCity, setClientCity] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [clientTaxId, setClientTaxId] = useState("");
  const [saveClient, setSaveClient] = useState(true);
  const [referenceNumber, setReferenceNumber] = useState("");
  const [issueDate, setIssueDate] = useState(
    () => new Date().toISOString().slice(0, 10),
  );
  const [dueDate, setDueDate] = useState("");
  const [taxEnabled, setTaxEnabled] = useState(false);
  const [taxRate, setTaxRate] = useState(0);
  const [taxLabel, setTaxLabel] = useState("Tax");
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState("draft");
  const [saveToCatalog, setSaveToCatalog] = useState(true);
  const [items, setItems] = useState<InvoiceLineInput[]>([emptyLine()]);
  const [invoiceNumber, setInvoiceNumber] = useState("");

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const [companyData, catalogItems, savedClients] = await Promise.all([
          api.getCompany(),
          api.getItems(),
          api.getClients(),
        ]);
        setCompany(companyData);
        setCatalog(catalogItems);
        setClients(savedClients);

        if (isNew) {
          setTaxRate(companyData.tax_rate);
          setTaxLabel(companyData.tax_label || "Tax");
          setNotes(companyData.notes_default || "");
          setInvoiceNumber(
            `${companyData.invoice_prefix}${String(companyData.next_invoice_number).padStart(4, "0")}`,
          );
        } else {
          const invoice = await api.getInvoice(Number(id));
          setInvoiceNumber(invoice.number);
          setClientName(invoice.client_name);
          setClientAddress(invoice.client_address);
          setClientCity(invoice.client_city);
          setClientPhone(invoice.client_phone);
          setClientEmail(invoice.client_email);
          setClientTaxId(invoice.client_tax_id);
          setReferenceNumber(invoice.reference_number || "");
          setIssueDate(invoice.issue_date);
          setDueDate(invoice.due_date);
          setTaxEnabled(Boolean(invoice.tax_enabled));
          setTaxRate(invoice.tax_rate);
          setTaxLabel(invoice.tax_label);
          setNotes(invoice.notes);
          setStatus(invoice.status);
          setItems(
            invoice.items?.length
              ? invoice.items.map((item) => ({
                  description: item.description,
                  quantity: item.quantity,
                  unit_price: item.unit_price,
                  unit: item.unit,
                }))
              : [emptyLine()],
          );
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load invoice");
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [id, isNew]);

  const totals = useMemo(
    () => calcTotals(items, taxEnabled, taxRate),
    [items, taxEnabled, taxRate],
  );

  const updateItem = (index: number, patch: Partial<InvoiceLineInput>) => {
    setItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, ...patch } : item)),
    );
  };

  const addItem = () => setItems((prev) => [...prev, emptyLine()]);

  const removeItem = (index: number) => {
    setItems((prev) =>
      prev.length === 1 ? [emptyLine()] : prev.filter((_, i) => i !== index),
    );
  };

  const applyCatalogItem = (index: number, catalogId: string) => {
    const selected = catalog.find((item) => String(item.id) === catalogId);
    if (!selected) return;
    updateItem(index, {
      description: selected.description,
      unit_price: selected.unit_price,
      unit: selected.unit,
    });
  };

  const applySavedClient = (clientId: string) => {
    const selected = clients.find((client) => String(client.id) === clientId);
    if (!selected) return;
    setClientName(selected.name);
    setClientAddress(selected.address);
    setClientCity(selected.city);
    setClientPhone(selected.phone);
    setClientEmail(selected.email);
    setClientTaxId(selected.tax_id);
  };

  const buildPayload = (): InvoicePayload => ({
    client_name: clientName,
    client_address: clientAddress,
    client_city: clientCity,
    client_phone: clientPhone,
    client_email: clientEmail,
    client_tax_id: clientTaxId,
    reference_number: referenceNumber,
    issue_date: issueDate,
    due_date: dueDate,
    tax_enabled: taxEnabled,
    tax_rate: taxRate,
    tax_label: taxLabel,
    notes,
    status,
    items: items.filter((item) => item.description.trim()),
    save_items_to_catalog: saveToCatalog,
    save_client: saveClient,
  });

  const handleSave = async () => {
    const payload = buildPayload();
    if (!payload.client_name.trim()) {
      setError("Client name is required");
      return;
    }
    if (payload.items.length === 0) {
      setError("Add at least one invoice item");
      return;
    }

    setSaving(true);
    setError("");
    try {
      const saved = isNew
        ? await api.createInvoice(payload)
        : await api.updateInvoice(Number(id), payload);
      navigate(`/invoices/${saved.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save invoice");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <p className="empty-state">Loading invoice editor…</p>;
  }

  return (
    <section className="editor-page">
      <div className="section-header">
        <div>
          <h1>{isNew ? "New Invoice" : `Edit ${invoiceNumber}`}</h1>
          <p className="section-desc">
            Enter line items manually or reuse saved catalog items. Taxes can be
            toggled on or off.
          </p>
        </div>
        <div className="section-actions">
          <Link className="btn btn-secondary" to="/">
            Cancel
          </Link>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleSave}
            disabled={saving}
          >
            {saving ? "Saving…" : "Save Invoice"}
          </button>
        </div>
      </div>

      {error ? <p className="error-banner">{error}</p> : null}

      <div className="editor-grid">
        <div className="panel">
          <h2>Client</h2>
          <div className="form-grid">
            <label className="span-2">
              Reuse saved client
              <select
                value=""
                onChange={(e) => applySavedClient(e.target.value)}
              >
                <option value="">Select a saved client…</option>
                {clients.map((client) => (
                  <option key={client.id} value={client.id}>
                    {client.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Name
              <input
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
              />
            </label>
            <label>
              Tax ID
              <input
                value={clientTaxId}
                onChange={(e) => setClientTaxId(e.target.value)}
              />
            </label>
            <label className="span-2">
              Address
              <input
                value={clientAddress}
                onChange={(e) => setClientAddress(e.target.value)}
              />
            </label>
            <label>
              City / Region
              <input
                value={clientCity}
                onChange={(e) => setClientCity(e.target.value)}
              />
            </label>
            <label>
              Phone
              <input
                value={clientPhone}
                onChange={(e) => setClientPhone(e.target.value)}
              />
            </label>
            <label className="span-2">
              Email
              <input
                type="email"
                value={clientEmail}
                onChange={(e) => setClientEmail(e.target.value)}
              />
            </label>
            <label className="span-2 checkbox-row">
              <input
                type="checkbox"
                checked={saveClient}
                onChange={(e) => setSaveClient(e.target.checked)}
              />
              Save this client for reuse
            </label>
          </div>
        </div>

        <div className="panel">
          <h2>Invoice details</h2>
          <div className="form-grid">
            <label>
              Number
              <input value={invoiceNumber} readOnly />
            </label>
            <label>
              Reference Number
              <input
                value={referenceNumber}
                onChange={(e) => setReferenceNumber(e.target.value)}
                placeholder="PO, work order, job #…"
              />
            </label>
            <label>
              Status
              <select value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="draft">Draft</option>
                <option value="sent">Sent</option>
                <option value="paid">Paid</option>
                <option value="void">Void</option>
              </select>
            </label>
            <label>
              Issue date
              <input
                type="date"
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
              />
            </label>
            <label>
              Due date
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </label>
            <label className="toggle-row span-2">
              <span>Taxes</span>
              <button
                type="button"
                className={`toggle ${taxEnabled ? "on" : "off"}`}
                onClick={() => setTaxEnabled((prev) => !prev)}
                aria-pressed={taxEnabled}
              >
                {taxEnabled ? "ON" : "OFF"}
              </button>
            </label>
            <label>
              Tax label
              <input
                value={taxLabel}
                onChange={(e) => setTaxLabel(e.target.value)}
                disabled={!taxEnabled}
              />
            </label>
            <label>
              Tax rate (%)
              <input
                type="number"
                min={0}
                step={0.01}
                value={taxRate}
                onChange={(e) => setTaxRate(Number(e.target.value))}
                disabled={!taxEnabled}
              />
            </label>
            <label className="span-2 checkbox-row">
              <input
                type="checkbox"
                checked={saveToCatalog}
                onChange={(e) => setSaveToCatalog(e.target.checked)}
              />
              Save new item descriptions to reusable catalog
            </label>
          </div>
        </div>
      </div>

      <div className="panel">
        <div className="panel-header-row">
          <h2>Line items</h2>
          <button type="button" className="btn btn-secondary" onClick={addItem}>
            Add row
          </button>
        </div>
        <div className="data-table-scroll">
          <table className={DATA_TABLE_CLASS}>
            <thead>
              <tr>
                <th className={DATA_TABLE_TH}>Reuse item</th>
                <th className={DATA_TABLE_TH}>Description</th>
                <th className={`${DATA_TABLE_TH} num`}>Qty</th>
                <th className={DATA_TABLE_TH}>Unit</th>
                <th className={`${DATA_TABLE_TH} num`}>Price</th>
                <th className={`${DATA_TABLE_TH} num`}>Amount</th>
                <th className={DATA_TABLE_TH} />
              </tr>
            </thead>
            <tbody>
              {items.map((item, index) => (
                <tr key={index}>
                  <td className={DATA_TABLE_TD}>
                    <select
                      value=""
                      onChange={(e) => applyCatalogItem(index, e.target.value)}
                    >
                      <option value="">Select…</option>
                      {catalog.map((catalogItem) => (
                        <option key={catalogItem.id} value={catalogItem.id}>
                          {catalogItem.description}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className={DATA_TABLE_TD}>
                    <input
                      value={item.description}
                      onChange={(e) =>
                        updateItem(index, { description: e.target.value })
                      }
                      placeholder="Service or product"
                    />
                  </td>
                  <td className={`${DATA_TABLE_TD} num`}>
                    <input
                      type="number"
                      min={0}
                      step={0.01}
                      value={item.quantity}
                      onChange={(e) =>
                        updateItem(index, { quantity: Number(e.target.value) })
                      }
                    />
                  </td>
                  <td className={DATA_TABLE_TD}>
                    <input
                      value={item.unit}
                      onChange={(e) =>
                        updateItem(index, { unit: e.target.value })
                      }
                    />
                  </td>
                  <td className={`${DATA_TABLE_TD} num`}>
                    <input
                      type="number"
                      min={0}
                      step={0.01}
                      value={item.unit_price}
                      onChange={(e) =>
                        updateItem(index, {
                          unit_price: Number(e.target.value),
                        })
                      }
                    />
                  </td>
                  <td className={`${DATA_TABLE_TD} num`}>
                    {formatMoney(
                      item.quantity * item.unit_price,
                      company?.currency ?? "USD",
                    )}
                  </td>
                  <td className={DATA_TABLE_TD}>
                    <button
                      type="button"
                      className="btn btn-small btn-danger"
                      onClick={() => removeItem(index)}
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="editor-totals">
          <div>
            <span>Subtotal</span>
            <strong>
              {formatMoney(totals.subtotal, company?.currency ?? "USD")}
            </strong>
          </div>
          <div>
            <span>
              {taxEnabled
                ? `${taxLabel || "Tax"} (${taxRate}%)`
                : "Tax (off)"}
            </span>
            <strong>
              {formatMoney(totals.taxAmount, company?.currency ?? "USD")}
            </strong>
          </div>
          <div className="grand-total">
            <span>Total</span>
            <strong>
              {formatMoney(totals.total, company?.currency ?? "USD")}
            </strong>
          </div>
        </div>

        <label className="notes-field">
          Notes
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </label>
      </div>
    </section>
  );
}
