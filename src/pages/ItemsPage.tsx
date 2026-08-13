import { useEffect, useState, type FormEvent } from "react";
import {
  api,
  formatMoney,
  type CatalogItem,
  type Company,
} from "../api";
import {
  DATA_TABLE_CLASS,
  DATA_TABLE_TD,
  DATA_TABLE_TH,
  DataTableFrame,
  DataTableSection,
} from "../components/DataTable";

const emptyForm = {
  description: "",
  unit_price: 0,
  unit: "ea",
};

export function ItemsPage() {
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [company, setCompany] = useState<Company | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const [itemList, companyData] = await Promise.all([
        api.getItems(),
        api.getCompany(),
      ]);
      setItems(itemList);
      setCompany(companyData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load items");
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
    if (!form.description.trim()) {
      setError("Description is required");
      return;
    }
    setError("");
    try {
      if (editingId) {
        await api.updateItem(editingId, form);
      } else {
        await api.createItem(form);
      }
      resetForm();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save item");
    }
  };

  const startEdit = (item: CatalogItem) => {
    setEditingId(item.id);
    setForm({
      description: item.description,
      unit_price: item.unit_price,
      unit: item.unit,
    });
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Delete this catalog item?")) return;
    try {
      await api.deleteItem(id);
      if (editingId === id) resetForm();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete item");
    }
  };

  return (
    <DataTableSection
      title="Reusable Items"
      description="Write items once and reuse them when creating invoices."
    >
      {error ? <p className="error-banner">{error}</p> : null}

      <form className="item-form panel" onSubmit={handleSubmit}>
        <div className="form-grid">
          <label className="span-2">
            Description
            <input
              value={form.description}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, description: e.target.value }))
              }
              placeholder="Labor, parts, service fee…"
            />
          </label>
          <label>
            Unit price
            <input
              type="number"
              min={0}
              step={0.01}
              value={form.unit_price}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  unit_price: Number(e.target.value),
                }))
              }
            />
          </label>
          <label>
            Unit
            <input
              value={form.unit}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, unit: e.target.value }))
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
            {editingId ? "Update item" : "Add item"}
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
                <th className={DATA_TABLE_TH}>Description</th>
                <th className={DATA_TABLE_TH}>Unit</th>
                <th className={`${DATA_TABLE_TH} num`}>Price</th>
                <th className={DATA_TABLE_TH}>Updated</th>
                <th className={DATA_TABLE_TH}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td className={DATA_TABLE_TD} colSpan={5}>
                    No reusable items yet.
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.id}>
                    <td className={DATA_TABLE_TD}>{item.description}</td>
                    <td className={DATA_TABLE_TD}>{item.unit}</td>
                    <td className={`${DATA_TABLE_TD} num`}>
                      {formatMoney(
                        item.unit_price,
                        company?.currency ?? "USD",
                      )}
                    </td>
                    <td className={DATA_TABLE_TD}>
                      {item.updated_at?.slice(0, 10)}
                    </td>
                    <td className={DATA_TABLE_TD}>
                      <div className="row-actions">
                        <button
                          type="button"
                          className="btn btn-small btn-secondary"
                          onClick={() => startEdit(item)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-small btn-danger"
                          onClick={() => handleDelete(item.id)}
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
