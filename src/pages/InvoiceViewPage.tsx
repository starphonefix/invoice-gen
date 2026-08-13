import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, type Company, type Invoice } from "../api";
import { InvoiceDocument } from "../components/InvoiceDocument";

export function InvoiceViewPage() {
  const { id } = useParams();
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [company, setCompany] = useState<Company | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const [invoiceData, companyData] = await Promise.all([
          api.getInvoice(Number(id)),
          api.getCompany(),
        ]);
        setInvoice(invoiceData);
        setCompany(companyData);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load invoice");
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [id]);

  if (loading) {
    return <p className="empty-state">Loading invoice…</p>;
  }

  if (error || !invoice || !company) {
    return (
      <section>
        <p className="error-banner">{error || "Invoice not found"}</p>
        <Link className="btn btn-secondary" to="/">
          Back to invoices
        </Link>
      </section>
    );
  }

  return (
    <section className="invoice-view-page">
      <div className="section-header no-print">
        <div>
          <h1>Invoice {invoice.number}</h1>
          <p className="section-desc">
            Print in A4 format or download a PDF. Company data comes from the
            Company panel.
          </p>
        </div>
        <div className="section-actions">
          <Link className="btn btn-secondary" to="/">
            Back
          </Link>
          <Link className="btn btn-secondary" to={`/invoices/${invoice.id}/edit`}>
            Edit
          </Link>
        </div>
      </div>
      <InvoiceDocument invoice={invoice} company={company} />
    </section>
  );
}
