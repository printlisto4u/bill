import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Upload, Download, Trash2, Edit2, Plus, Package } from "lucide-react";
import { api } from "../api.js";
import { formatINR, fromPaise, toPaise } from "../utils/money.js";
import PaginationBar from "./PaginationBar.jsx";

const blank = () => ({
  name: "",
  nameHindi: "",
  code: "",
  category: "General",
  hsn: "",
  unit: "Nos",
  rateRupees: "",
  gstPercent: 0,
  taxIncl: false,
});

export default function ProductsTab({ products, userRole, onReload }) {
  const { t } = useTranslation();
  const [form, setForm] = useState(blank());
  const [editId, setEditId] = useState(null);
  const [q, setQ] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [selectedIds, setSelectedIds] = useState([]);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const [importRes, setImportRes] = useState(null);
  const [mobilePane, setMobilePane] = useState("list"); // list | form
  const fileRef = useRef(null);

  const categories = useMemo(
    () => Array.from(new Set(products.map((p) => p.category || "General"))).sort(),
    [products]
  );

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== "all" && (p.category || "General") !== categoryFilter) return false;
      if (!s) return true;
      return (
        p.name.toLowerCase().includes(s) ||
        (p.nameHindi || "").toLowerCase().includes(s) ||
        (p.code || "").toLowerCase().includes(s)
      );
    });
  }, [products, q, categoryFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / limit));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * limit, safePage * limit);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    setErr("");
    try {
      const payload = {
        name: form.name.trim(),
        nameHindi: form.nameHindi.trim(),
        code: form.code.trim(),
        category: form.category.trim() || "General",
        hsn: form.hsn.trim(),
        unit: form.unit.trim() || "Nos",
        rate: toPaise(form.rateRupees || 0),
        gstPercent: Number(form.gstPercent) || 0,
        taxIncl: Boolean(form.taxIncl),
      };
      if (editId) {
        await api.updateProduct(editId, payload);
      } else {
        await api.createProduct(payload);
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

  const handleImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErr("");
    setImportRes(null);
    try {
      const res = await api.importProductsFile(file);
      setImportRes(res);
      await onReload();
    } catch (e2) {
      setErr(e2.message);
    } finally {
      e.target.value = "";
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Delete this item?")) return;
    try {
      await api.deleteProduct(id);
      setSelectedIds((prev) => prev.filter((x) => x !== id));
      await onReload();
    } catch (e2) {
      setErr(e2.message);
    }
  };

  const handleBulkDelete = async () => {
    if (!selectedIds.length || !confirm(`Delete ${selectedIds.length} selected items?`)) return;
    try {
      await api.bulkDeleteProducts(selectedIds);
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
          <Package size={16} /> Items ({filtered.length})
        </button>
        <button
          type="button"
          className={`subtab-btn ${mobilePane === "form" ? "active" : ""}`}
          onClick={() => setMobilePane("form")}
        >
          <Plus size={16} /> {editId ? t("common.edit") : t("products.add")}
        </button>
      </div>

      <div className={`two-col mobile-col-${mobilePane}`}>
      <div className="col-form stack-md">
        <form className="card stack-md" onSubmit={handleSubmit}>
          <h3>{editId ? t("common.edit") : t("products.add")}</h3>
          {err && <div className="alert-error">{err}</div>}
          <label className="field">
            <span>{t("products.name")} *</span>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </label>
          <label className="field">
            <span>{t("products.nameHindi")}</span>
            <input
              value={form.nameHindi}
              onChange={(e) => setForm({ ...form, nameHindi: e.target.value })}
            />
          </label>
          <div className="row-2">
            <label className="field">
              <span>{t("products.rate")} *</span>
              <input
                type="number"
                min="0"
                step="any"
                required
                value={form.rateRupees}
                onChange={(e) => setForm({ ...form, rateRupees: e.target.value })}
              />
            </label>
            <label className="field">
              <span>{t("products.unit")}</span>
              <input
                type="text"
                list="unit-suggestions"
                placeholder="e.g. Nos, Kg, Packet, Dozen"
                value={form.unit}
                onChange={(e) => setForm({ ...form, unit: e.target.value })}
              />
              <datalist id="unit-suggestions">
                {["Nos", "Pcs", "Kg", "Gm", "Ltr", "Box", "Ream", "Set", "Meter", "Packet", "Dozen", "Bottle", "Sheet", "Roll", "Sq.Ft"].map((u) => (
                  <option key={u} value={u} />
                ))}
              </datalist>
            </label>
          </div>
          <div className="row-2">
            <label className="field">
              <span>{t("products.gst")}</span>
              <select
                value={form.gstPercent}
                onChange={(e) => setForm({ ...form, gstPercent: Number(e.target.value) })}
              >
                {[0, 5, 12, 18, 28].map((g) => (
                  <option key={g} value={g}>
                    {g}%
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>{t("products.hsn")}</span>
              <input
                value={form.hsn}
                onChange={(e) => setForm({ ...form, hsn: e.target.value })}
              />
            </label>
          </div>
          <label className="check-row">
            <input
              type="checkbox"
              checked={form.taxIncl}
              onChange={(e) => setForm({ ...form, taxIncl: e.target.checked })}
            />
            <span>{t("products.taxIncl")}</span>
          </label>

          <div className="row-gap">
            <button type="submit" className="btn-primary-lg" disabled={saving}>
              {saving ? t("common.loading") : t("products.save")}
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

        {/* Bulk Excel / CSV Import */}
        <div className="card stack-md">
          <h4>{t("products.importBtn")}</h4>
          <div className="row-gap" style={{ flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn-secondary-lg"
              onClick={() => fileRef.current?.click()}
            >
              <Upload size={16} /> {t("products.importBtn")}
            </button>
            <a className="btn-ghost-sm" href={api.sampleCsvUrl} download="sample-products.csv">
              <Download size={16} /> {t("products.sampleBtn")}
            </a>
            <input
              ref={fileRef}
              type="file"
              accept=".csv,.xlsx,.xls"
              onChange={handleImport}
              hidden
            />
          </div>
          {importRes && (
            <div className="alert-info">
              Imported <b>{importRes.importedCount}</b> items. Errors: <b>{importRes.errorCount}</b>
              {importRes.errors?.length > 0 && (
                <ul style={{ margin: "6px 0 0 18px" }}>
                  {importRes.errors.slice(0, 8).map((er, i) => (
                    <li key={i}>
                      Row {er.row}: {er.message}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="col-list card stack-md">
        <div className="row-between" style={{ flexWrap: "wrap" }}>
          <h3>
            {t("products.title")} ({filtered.length})
          </h3>
          <div className="row-gap" style={{ flexWrap: "wrap" }}>
            <select
              className="filter-select"
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="all">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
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
        </div>

        {userRole === "owner" && paged.length > 0 && (
          <div className="bulk-bar">
            <label className="check-row-sm">
              <input
                type="checkbox"
                checked={paged.length > 0 && paged.every((p) => selectedIds.includes(p._id))}
                onChange={(e) =>
                  setSelectedIds(e.target.checked ? paged.map((p) => p._id) : [])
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
          <div className="empty-state">{t("products.empty")}</div>
        ) : (
          <div className="list-cards">
            {paged.map((p) => (
              <div
                key={p._id}
                className={`bill-list-row ${selectedIds.includes(p._id) ? "selected-row" : ""}`}
              >
                <div className="row-gap">
                  {userRole === "owner" && (
                    <input
                      type="checkbox"
                      className="row-check"
                      checked={selectedIds.includes(p._id)}
                      onChange={() =>
                        setSelectedIds((prev) =>
                          prev.includes(p._id)
                            ? prev.filter((x) => x !== p._id)
                            : [...prev, p._id]
                        )
                      }
                    />
                  )}
                  <div>
                    <b>{p.name}</b> {p.nameHindi && <span className="muted">({p.nameHindi})</span>}
                    <div className="muted">
                      {formatINR(p.rate)} / {p.unit} • GST {p.gstPercent}% • {p.category || "General"}
                    </div>
                  </div>
                </div>
                <div className="row-gap">
                  <button
                    type="button"
                    className="btn-ghost-sm"
                    onClick={() => {
                      setEditId(p._id);
                      setForm({
                        name: p.name || "",
                        nameHindi: p.nameHindi || "",
                        code: p.code || "",
                        category: p.category || "General",
                        hsn: p.hsn || "",
                        unit: p.unit || "Nos",
                        rateRupees: String(fromPaise(p.rate)),
                        gstPercent: p.gstPercent ?? 0,
                        taxIncl: Boolean(p.taxIncl),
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
                      onClick={() => handleDelete(p._id)}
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
