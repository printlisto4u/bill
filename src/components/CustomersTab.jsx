import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Trash2, Edit2 } from "lucide-react";
import { api } from "../api.js";

const blank = () => ({ name: "", phone: "", address: "", gstin: "", state: "" });

export default function CustomersTab({ customers, userRole, onReload }) {
  const { t } = useTranslation();
  const [form, setForm] = useState(blank());
  const [editId, setEditId] = useState(null);
  const [q, setQ] = useState("");
  const [err, setErr] = useState("");
  const [saving, setSaving] = useState(false);

  const filtered = customers.filter((c) => {
    const s = q.trim().toLowerCase();
    if (!s) return true;
    return c.name.toLowerCase().includes(s) || (c.phone || "").includes(s);
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    setErr("");
    try {
      if (editId) {
        await api.updateCustomer(editId, form);
      } else {
        await api.createCustomer(form);
      }
      setForm(blank());
      setEditId(null);
      await onReload();
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Delete this customer?")) return;
    try {
      await api.deleteCustomer(id);
      await onReload();
    } catch (e2) {
      setErr(e2.message);
    }
  };

  return (
    <div className="two-col">
      <form className="card stack-md" onSubmit={handleSubmit}>
        <h3>{editId ? t("common.edit") : t("customers.add")}</h3>
        {err && <div className="alert-error">{err}</div>}
        <label className="field">
          <span>{t("customers.name")} *</span>
          <input
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
        </label>
        <label className="field">
          <span>{t("customers.phone")}</span>
          <input
            type="tel"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
          />
        </label>
        <label className="field">
          <span>{t("customers.address")}</span>
          <textarea
            rows={2}
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
          />
        </label>
        <label className="field">
          <span>{t("customers.gstin")}</span>
          <input
            value={form.gstin}
            onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })}
          />
        </label>
        <div className="row-gap">
          <button type="submit" className="btn-primary-lg" disabled={saving}>
            {saving ? t("common.loading") : t("customers.save")}
          </button>
          {editId && (
            <button
              type="button"
              className="btn-secondary-lg"
              onClick={() => {
                setEditId(null);
                setForm(blank());
              }}
            >
              {t("common.cancel")}
            </button>
          )}
        </div>
      </form>

      <div className="card stack-md">
        <div className="row-between">
          <h3>{t("customers.title")} ({filtered.length})</h3>
          <input
            className="search-sm"
            placeholder={t("common.search")}
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        {filtered.length === 0 ? (
          <div className="empty-state">{t("customers.empty")}</div>
        ) : (
          <div className="list-cards">
            {filtered.map((c) => (
              <div key={c._id} className="bill-list-row">
                <div>
                  <b>{c.name}</b>
                  <div className="muted">
                    {c.phone || "No phone"} {c.address ? `• ${c.address}` : ""}
                  </div>
                </div>
                <div className="row-gap">
                  <button
                    type="button"
                    className="btn-ghost-sm"
                    onClick={() => {
                      setEditId(c._id);
                      setForm({
                        name: c.name || "",
                        phone: c.phone || "",
                        address: c.address || "",
                        gstin: c.gstin || "",
                        state: c.state || "",
                      });
                    }}
                  >
                    <Edit2 size={16} />
                  </button>
                  {userRole === "owner" && (
                    <button
                      type="button"
                      className="btn-icon-danger"
                      onClick={() => handleDelete(c._id)}
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
