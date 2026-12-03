import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Trash2, Edit2, Plus, Users } from "lucide-react";
import { api } from "../api.js";
import PaginationBar from "./PaginationBar.jsx";

const blank = () => ({ name: "", phone: "", address: "", gstin: "", state: "", stateCode: "" });

export default function CustomersTab({ customers, userRole, onReload }) {
  const { t } = useTranslation();
  const [form, setForm] = useState(blank());
  const [editId, setEditId] = useState(null);
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [selectedIds, setSelectedIds] = useState([]);
  const [err, setErr] = useState("");
  const [saving, setSaving] = useState(false);
  const [mobilePane, setMobilePane] = useState("list"); // list | form

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return customers;
    return customers.filter(
      (c) => c.name.toLowerCase().includes(s) || (c.phone || "").includes(s)
    );
  }, [customers, q]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / limit));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * limit, safePage * limit);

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
      setMobilePane("list");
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
      setSelectedIds((prev) => prev.filter((x) => x !== id));
      await onReload();
    } catch (e2) {
      setErr(e2.message);
    }
  };

  const handleBulkDelete = async () => {
    if (!selectedIds.length || !confirm(`Delete ${selectedIds.length} selected customers?`)) return;
    try {
      await api.bulkDeleteCustomers(selectedIds);
      setSelectedIds([]);
      await onReload();
    } catch (e2) {
      setErr(e2.message);
    }
  };

  return (
    <div className="stack-md">
      <div className="mobile-pane-switch">
        <button
          type="button"
          className={`subtab-btn ${mobilePane === "list" ? "active" : ""}`}
          onClick={() => setMobilePane("list")}
        >
          <Users size={16} /> Customers ({filtered.length})
        </button>
        <button
          type="button"
          className={`subtab-btn ${mobilePane === "form" ? "active" : ""}`}
          onClick={() => setMobilePane("form")}
        >
          <Plus size={16} /> {editId ? t("common.edit") : t("customers.add")}
        </button>
      </div>

      <div className={`two-col mobile-col-${mobilePane}`}>
      <form className="col-form card stack-md" onSubmit={handleSubmit}>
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
        <div className="row-2">
          <label className="field">
            <span>{t("customers.state")}</span>
            <input
              placeholder="e.g. Delhi / Bihar"
              value={form.state}
              onChange={(e) => setForm({ ...form, state: e.target.value })}
            />
          </label>
          <label className="field">
            <span>State Code</span>
            <input
              placeholder="e.g. 07 / 10"
              value={form.stateCode}
              onChange={(e) => setForm({ ...form, stateCode: e.target.value })}
            />
          </label>
        </div>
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

      <div className="col-list card stack-md">
        <div className="row-between" style={{ flexWrap: "wrap" }}>
          <h3>{t("customers.title")} ({filtered.length})</h3>
          <input
            className="search-sm"
            placeholder={t("common.search")}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
          />
        </div>

        {userRole === "owner" && paged.length > 0 && (
          <div className="bulk-bar">
            <label className="check-row-sm">
              <input
                type="checkbox"
                checked={paged.length > 0 && paged.every((c) => selectedIds.includes(c._id))}
                onChange={(e) =>
                  setSelectedIds(e.target.checked ? paged.map((c) => c._id) : [])
                }
              />
              <span>Select Page ({selectedIds.length} selected)</span>
            </label>
            {selectedIds.length > 0 && (
              <button type="button" className="btn-danger-sm" onClick={handleBulkDelete}>
                <Trash2 size={14} /> Delete Selected ({selectedIds.length})
              </button>
            )}
          </div>
        )}

        {paged.length === 0 ? (
          <div className="empty-state">{t("customers.empty")}</div>
        ) : (
          <div className="list-cards">
            {paged.map((c) => (
              <div
                key={c._id}
                className={`bill-list-row ${selectedIds.includes(c._id) ? "selected-row" : ""}`}
              >
                <div className="row-gap">
                  {userRole === "owner" && (
                    <input
                      type="checkbox"
                      className="row-check"
                      checked={selectedIds.includes(c._id)}
                      onChange={() =>
                        setSelectedIds((prev) =>
                          prev.includes(c._id)
                            ? prev.filter((x) => x !== c._id)
                            : [...prev, c._id]
                        )
                      }
                    />
                  )}
                  <div>
                    <b>{c.name}</b>
                    <div className="muted">
                      {c.phone || "No phone"} {c.address ? `• ${c.address}` : ""}
                    </div>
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
                        stateCode: c.stateCode || "",
                      });
                      setMobilePane("form");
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

        <PaginationBar
          page={safePage}
          totalPages={totalPages}
          total={filtered.length}
          limit={limit}
          onPageChange={setPage}
          onLimitChange={(l) => {
            setLimit(l);
            setPage(1);
          }}
        />
      </div>
      </div>
    </div>
  );
}
