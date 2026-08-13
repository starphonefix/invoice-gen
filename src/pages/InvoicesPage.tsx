import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  DATA_TABLE_CLASS,
  DATA_TABLE_TD,
  DATA_TABLE_TH,
  DataTableFrame,
  DataTableSection,
} from "../components/DataTable";
import { api, formatMoney, type Company, type Invoice } from "../api";

export function InvoicesPage() {
  const navigate = useNavigate();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [company, setCompany] = useState<Company | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const [invoiceList, companyData] = await Promise.all([
        api.getInvoices(),
        api.getCompany(),
      ]);
      setInvoices(invoiceList);
      setCompany(companyData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load invoices");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleDelete = async (id: number, number: string) => {
    if (!window.confirm(`Delete invoice ${number}?`)) return;
    try {
      await api.deleteInvoice(id);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete invoice");
    }
  };

  return (
    <DataTableSection
      title="Invoices"
      description="Create, print, and download A4 invoices. Data stays in this browser only."
      actions={
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => navigate("/invoices/new")}
        >
          New Invoice
        </button>
      }
    >
      {error ? <p className="error-banner">{error}</p> : null}
      <DataTableFrame>
        {loading ? (
          <p className="empty-state">Loading…</p>
        ) : (
          <table className={DATA_TABLE_CLASS}>
            <thead>
              <tr>
                <th className={DATA_TABLE_TH}>Number</th>
                <th className={DATA_TABLE_TH}>Reference</th>
                <th className={DATA_TABLE_TH}>Client</th>
                <th className={DATA_TABLE_TH}>Date</th>
                <th className={DATA_TABLE_TH}>Status</th>
                <th className={DATA_TABLE_TH}>Tax</th>
                <th className={`${DATA_TABLE_TH} num`}>Items</th>
                <th className={`${DATA_TABLE_TH} num`}>Total</th>
                <th className={DATA_TABLE_TH}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {invoices.length === 0 ? (
                <tr>
                  <td className={DATA_TABLE_TD} colSpan={9}>
                    No invoices yet. Create your first invoice.
                  </td>
                </tr>
              ) : (
                invoices.map((invoice) => (
                  <tr key={invoice.id}>
                    <td className={DATA_TABLE_TD}>
                      <Link to={`/invoices/${invoice.id}`}>{invoice.number}</Link>
                    </td>
                    <td className={DATA_TABLE_TD}>
                      {invoice.reference_number || "—"}
                    </td>
                    <td className={DATA_TABLE_TD}>
                      {invoice.client_name || "—"}
                    </td>
                    <td className={DATA_TABLE_TD}>{invoice.issue_date}</td>
                    <td className={DATA_TABLE_TD}>
                      <span className={`badge badge-${invoice.status}`}>
                        {invoice.status}
                      </span>
                    </td>
                    <td className={DATA_TABLE_TD}>
                      {invoice.tax_enabled ? `On (${invoice.tax_rate}%)` : "Off"}
                    </td>
                    <td className={`${DATA_TABLE_TD} num`}>
                      {invoice.item_count ?? 0}
                    </td>
                    <td className={`${DATA_TABLE_TD} num`}>
                      {formatMoney(
                        invoice.total ?? 0,
                        company?.currency ?? "USD",
                      )}
                    </td>
                    <td className={DATA_TABLE_TD}>
                      <div className="row-actions">
                        <Link
                          className="btn btn-small btn-secondary"
                          to={`/invoices/${invoice.id}`}
                        >
                          Open
                        </Link>
                        <Link
                          className="btn btn-small btn-secondary"
                          to={`/invoices/${invoice.id}/edit`}
                        >
                          Edit
                        </Link>
                        <button
                          type="button"
                          className="btn btn-small btn-danger"
                          onClick={() => handleDelete(invoice.id, invoice.number)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </DataTableFrame>
    </DataTableSection>
  );
}
