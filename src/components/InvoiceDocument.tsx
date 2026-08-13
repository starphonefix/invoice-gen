import { useRef } from "react";
import html2pdf from "html2pdf.js";
import type { Company, Invoice } from "../api";
import { formatMoney } from "../api";

type InvoiceDocumentProps = {
  invoice: Invoice;
  company: Company;
  showActions?: boolean;
};

export function InvoiceDocument({
  invoice,
  company,
  showActions = true,
}: InvoiceDocumentProps) {
  const printRef = useRef<HTMLDivElement>(null);
  const items = invoice.items ?? [];
  const subtotal =
    invoice.subtotal ??
    items.reduce((sum, item) => sum + item.quantity * item.unit_price, 0);
  const taxAmount =
    invoice.taxAmount ??
    (invoice.tax_enabled ? subtotal * (invoice.tax_rate / 100) : 0);
  const total = invoice.total ?? subtotal + taxAmount;

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPdf = async () => {
    if (!printRef.current) return;
    const filename = `${invoice.number || "invoice"}.pdf`;
    await html2pdf()
      .set({
        margin: [8, 8, 8, 8],
        filename,
        image: { type: "jpeg", quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, logging: false },
        jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
        pagebreak: { mode: ["css", "legacy"] },
      })
      .from(printRef.current)
      .save();
  };

  return (
    <div className="invoice-document-wrap">
      {showActions ? (
        <div className="invoice-toolbar no-print">
          <button type="button" className="btn btn-secondary" onClick={handlePrint}>
            Print A4
          </button>
          <button type="button" className="btn btn-primary" onClick={handleDownloadPdf}>
            Download PDF
          </button>
        </div>
      ) : null}

      <div className="a4-sheet" ref={printRef} id="invoice-print-area">
        <header className="invoice-header">
          <div className="invoice-company-block">
            <h1 className="invoice-company">{company.name || "Company"}</h1>
            {company.legal_name ? <p>{company.legal_name}</p> : null}
            <p>
              {[company.address, company.city, company.state, company.zip]
                .filter(Boolean)
                .join(", ")}
            </p>
            <p>
              {[company.phone, company.email, company.tax_id ? `Tax ID: ${company.tax_id}` : ""]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
          <div className="invoice-meta">
            <p className="invoice-title">INVOICE</p>
            <p>
              <strong>No.</strong> {invoice.number}
            </p>
            <p>
              <strong>Reference</strong>{" "}
              {invoice.reference_number?.trim() || "—"}
            </p>
            <p>
              <strong>Date</strong> {invoice.issue_date}
            </p>
            {invoice.due_date ? (
              <p>
                <strong>Due</strong> {invoice.due_date}
              </p>
            ) : null}
          </div>
        </header>

        <section className="invoice-bill-to">
          <h2>Bill To</h2>
          <p className="client-name">{invoice.client_name || "—"}</p>
          {[invoice.client_address, invoice.client_city].filter(Boolean).length >
          0 ? (
            <p>
              {[invoice.client_address, invoice.client_city]
                .filter(Boolean)
                .join(", ")}
            </p>
          ) : null}
          {[invoice.client_phone, invoice.client_email, invoice.client_tax_id]
            .filter(Boolean).length > 0 ? (
            <p>
              {[
                invoice.client_phone,
                invoice.client_email,
                invoice.client_tax_id ? `Tax ID: ${invoice.client_tax_id}` : "",
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          ) : null}
        </section>

        <table className="data-table invoice-items-table">
          <thead>
            <tr>
              <th className="data-table-th">Description</th>
              <th className="data-table-th num">Qty</th>
              <th className="data-table-th">Unit</th>
              <th className="data-table-th num">Price</th>
              <th className="data-table-th num">Amount</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td className="data-table-td" colSpan={5}>
                  No items
                </td>
              </tr>
            ) : (
              items.map((item) => (
                <tr key={item.id ?? `${item.description}-${item.sort_order}`}>
                  <td className="data-table-td">{item.description}</td>
                  <td className="data-table-td num">{item.quantity}</td>
                  <td className="data-table-td">{item.unit}</td>
                  <td className="data-table-td num">
                    {formatMoney(item.unit_price, company.currency)}
                  </td>
                  <td className="data-table-td num">
                    {formatMoney(item.quantity * item.unit_price, company.currency)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        <section className="invoice-totals">
          <div className="totals-box">
            <div>
              <span>Subtotal</span>
              <strong>{formatMoney(subtotal, company.currency)}</strong>
            </div>
            {invoice.tax_enabled ? (
              <div>
                <span>
                  {invoice.tax_label || "Tax"} ({invoice.tax_rate}%)
                </span>
                <strong>{formatMoney(taxAmount, company.currency)}</strong>
              </div>
            ) : null}
            <div className="grand-total">
              <span>Total</span>
              <strong>{formatMoney(total, company.currency)}</strong>
            </div>
          </div>
        </section>

        {invoice.notes ? (
          <section className="invoice-notes">
            <h2>Notes</h2>
            <p>{invoice.notes}</p>
          </section>
        ) : null}
      </div>
    </div>
  );
}
