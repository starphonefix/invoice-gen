import { useEffect, useState } from "react";
import { api, type Company } from "../api";
import { FolderTabs } from "../components/FolderTabs";

const TABS = [
  { id: "profile", label: "Company profile" },
  { id: "tax", label: "Tax & numbering" },
  { id: "defaults", label: "Defaults" },
];

export function CompanyPage() {
  const [activeTab, setActiveTab] = useState("profile");
  const [company, setCompany] = useState<Company | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const data = await api.getCompany();
        setCompany(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load company");
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, []);

  const updateField = <K extends keyof Company>(key: K, value: Company[K]) => {
    setCompany((prev) => (prev ? { ...prev, [key]: value } : prev));
  };

  const handleSave = async () => {
    if (!company) return;
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const saved = await api.saveCompany(company);
      setCompany(saved);
      setMessage("Company settings saved to local SQLite database.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save company");
    } finally {
      setSaving(false);
    }
  };

  if (loading || !company) {
    return (
      <section>
        {error ? <p className="error-banner">{error}</p> : null}
        <p className="empty-state">Loading company settings…</p>
      </section>
    );
  }

  return (
    <section className="company-page">
      <div className="section-header">
        <div>
          <h1>Company</h1>
          <p className="section-desc">
            These details appear on every printed invoice and PDF. Stored in this browser only.
          </p>
        </div>
        <div className="section-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleSave}
            disabled={saving}
          >
            {saving ? "Saving…" : "Save company"}
          </button>
        </div>
      </div>

      {error ? <p className="error-banner">{error}</p> : null}
      {message ? <p className="success-banner">{message}</p> : null}

      <FolderTabs tabs={TABS} activeId={activeTab} onChange={setActiveTab}>
        {activeTab === "profile" ? (
          <div className="form-grid">
            <label>
              Company name
              <input
                value={company.name}
                onChange={(e) => updateField("name", e.target.value)}
              />
            </label>
            <label>
              Legal name
              <input
                value={company.legal_name}
                onChange={(e) => updateField("legal_name", e.target.value)}
              />
            </label>
            <label className="span-2">
              Address
              <input
                value={company.address}
                onChange={(e) => updateField("address", e.target.value)}
              />
            </label>
            <label>
              City
              <input
                value={company.city}
                onChange={(e) => updateField("city", e.target.value)}
              />
            </label>
            <label>
              State / Province
              <input
                value={company.state}
                onChange={(e) => updateField("state", e.target.value)}
              />
            </label>
            <label>
              ZIP / Postal
              <input
                value={company.zip}
                onChange={(e) => updateField("zip", e.target.value)}
              />
            </label>
            <label>
              Phone
              <input
                value={company.phone}
                onChange={(e) => updateField("phone", e.target.value)}
              />
            </label>
            <label>
              Email
              <input
                value={company.email}
                onChange={(e) => updateField("email", e.target.value)}
              />
            </label>
            <label>
              Website
              <input
                value={company.website}
                onChange={(e) => updateField("website", e.target.value)}
              />
            </label>
            <label>
              Company tax ID
              <input
                value={company.tax_id}
                onChange={(e) => updateField("tax_id", e.target.value)}
              />
            </label>
          </div>
        ) : null}

        {activeTab === "tax" ? (
          <div className="form-grid">
            <label>
              Default tax label
              <input
                value={company.tax_label}
                onChange={(e) => updateField("tax_label", e.target.value)}
              />
            </label>
            <label>
              Default tax rate (%)
              <input
                type="number"
                min={0}
                step={0.01}
                value={company.tax_rate}
                onChange={(e) => updateField("tax_rate", Number(e.target.value))}
              />
            </label>
            <label>
              Currency
              <input
                value={company.currency}
                onChange={(e) => updateField("currency", e.target.value)}
              />
            </label>
            <label>
              Invoice prefix
              <input
                value={company.invoice_prefix}
                onChange={(e) => updateField("invoice_prefix", e.target.value)}
              />
            </label>
            <label>
              Next invoice number
              <input
                type="number"
                min={1}
                value={company.next_invoice_number}
                onChange={(e) =>
                  updateField("next_invoice_number", Number(e.target.value))
                }
              />
            </label>
          </div>
        ) : null}

        {activeTab === "defaults" ? (
          <div className="form-grid">
            <label className="span-2">
              Default invoice notes
              <textarea
                rows={5}
                value={company.notes_default}
                onChange={(e) => updateField("notes_default", e.target.value)}
                placeholder="Payment terms, bank details, thank-you message…"
              />
            </label>
          </div>
        ) : null}
      </FolderTabs>
    </section>
  );
}
