import { useEffect, useState, type FormEvent } from "react";
import { api, type Client, type ClientInput } from "../api";
import {
  DATA_TABLE_CLASS,
  DATA_TABLE_TD,
  DATA_TABLE_TH,
  DataTableFrame,
  DataTableSection,
} from "../components/DataTable";

const emptyForm: ClientInput = {
  name: "",
  address: "",
  city: "",
  phone: "",
  email: "",
  tax_id: "",
};

export function ClientsPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [form, setForm] = useState<ClientInput>(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      setClients(await api.getClients());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load clients");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!form.name.trim()) {
      setError("Client name is required");
      return;
    }
    setError("");
    try {
      if (editingId) {
        await api.updateClient(editingId, form);
      } else {
        await api.createClient(form);
      }
      resetForm();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save client");
    }
  };

  const startEdit = (client: Client) => {
    setEditingId(client.id);
    setForm({
      name: client.name,
      address: client.address,
      city: client.city,
      phone: client.phone,
      email: client.email,
      tax_id: client.tax_id,
    });
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Delete this saved client?")) return;
    try {
      await api.deleteClient(id);
      if (editingId === id) resetForm();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete client");
    }
  };

  return (
    <DataTableSection
      title="Clients"
      description="Save clients once and reuse them when creating invoices."
    >
      {error ? <p className="error-banner">{error}</p> : null}

      <form className="item-form panel" onSubmit={handleSubmit}>
        <div className="form-grid">
          <label>
            Name
            <input
              value={form.name}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, name: e.target.value }))
              }
              placeholder="Client or company name"
            />
          </label>
          <label>
            Tax ID
            <input
              value={form.tax_id}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, tax_id: e.target.value }))
              }
            />
          </label>
          <label className="span-2">
            Address
            <input
              value={form.address}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, address: e.target.value }))
              }
            />
          </label>
          <label>
            City / Region
            <input
              value={form.city}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, city: e.target.value }))
              }
            />
          </label>
          <label>
            Phone
            <input
              value={form.phone}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, phone: e.target.value }))
              }
            />
          </label>
          <label className="span-2">
            Email
            <input
              type="email"
              value={form.email}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, email: e.target.value }))
              }
            />
          </label>
        </div>
        <div className="section-actions">
          {editingId ? (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={resetForm}
            >
              Cancel edit
            </button>
          ) : null}
          <button type="submit" className="btn btn-primary">
            {editingId ? "Update client" : "Save client"}
          </button>
        </div>
      </form>

      <DataTableFrame>
        {loading ? (
          <p className="empty-state">Loading…</p>
        ) : (
          <table className={DATA_TABLE_CLASS}>
            <thead>
              <tr>
                <th className={DATA_TABLE_TH}>Name</th>
                <th className={DATA_TABLE_TH}>Phone</th>
                <th className={DATA_TABLE_TH}>Email</th>
                <th className={DATA_TABLE_TH}>City</th>
                <th className={DATA_TABLE_TH}>Tax ID</th>
                <th className={DATA_TABLE_TH}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {clients.length === 0 ? (
                <tr>
                  <td className={DATA_TABLE_TD} colSpan={6}>
                    No saved clients yet.
                  </td>
                </tr>
              ) : (
                clients.map((client) => (
                  <tr key={client.id}>
                    <td className={DATA_TABLE_TD}>{client.name}</td>
                    <td className={DATA_TABLE_TD}>{client.phone || "—"}</td>
                    <td className={DATA_TABLE_TD}>{client.email || "—"}</td>
                    <td className={DATA_TABLE_TD}>{client.city || "—"}</td>
                    <td className={DATA_TABLE_TD}>{client.tax_id || "—"}</td>
                    <td className={DATA_TABLE_TD}>
                      <div className="row-actions">
                        <button
                          type="button"
                          className="btn btn-small btn-secondary"
                          onClick={() => startEdit(client)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-small btn-danger"
                          onClick={() => handleDelete(client.id)}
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
