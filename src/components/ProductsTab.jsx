import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Upload, Download, Trash2, Edit2 } from "lucide-react";
import { api } from "../api.js";
import { formatINR, fromPaise, toPaise } from "../utils/money.js";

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
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const [importRes, setImportRes] = useState(null);
  const fileRef = useRef(null);

  const filtered = products.filter((p) => {
    const s = q.trim().toLowerCase();
    if (!s) return true;
    return (
      p.name.toLowerCase().includes(s) ||
      (p.nameHindi || "").toLowerCase().includes(s) ||
      (p.code || "").toLowerCase().includes(s)
    );
  });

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
      await onReload();
    } catch (e2) {
      setErr(e2.message);
    }
  };

  return (
    <div className="two-col">
      <div className="stack-md">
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
          <div className="row-gap">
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

      <div className="card stack-md">
        <div className="row-between">
          <h3>
            {t("products.title")} ({filtered.length})
          </h3>
          <input
            className="search-sm"
            placeholder={t("common.search")}
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>

        {filtered.length === 0 ? (
          <div className="empty-state">{t("products.empty")}</div>
        ) : (
          <div className="list-cards">
            {filtered.map((p) => (
              <div key={p._id} className="bill-list-row">
                <div>
                  <b>{p.name}</b> {p.nameHindi && <span className="muted">({p.nameHindi})</span>}
                  <div className="muted">
                    {formatINR(p.rate)} / {p.unit} • GST {p.gstPercent}%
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
      </div>
    </div>
  );
}
