import { useRef, useState } from "react";
import { GST_RATES, UNITS } from "../data.js";
import { CSV_TEMPLATE, calcLine, inr, productsFromCSV } from "../utils.js";

const blank = () => ({
  name: "",
  code: "",
  category: "ACCESSORIES",
  categoryKey: "C.",
  hsn: "8415",
  unit: "Nos",
  rate: 0,
  gst: 18,
  taxIncl: false,
  italic: false,
});

export default function ProductsTab({
  companyName,
  products,
  onCreateProduct,
  onUpdateProduct,
  onDeleteProduct,
  onBulkAddProducts,
  onReplaceProducts,
  onReset,
  canReset,
}) {
  const [form, setForm] = useState(blank());
  const [editId, setEditId] = useState(null);
  const [q, setQ] = useState("");
  const [bulk, setBulk] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const fileRef = useRef();

  const f = (k) => (e) =>
    setForm({
      ...form,
      [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value,
    });

  const submit = async () => {
    if (!form.name.trim()) return setMsg("Product description is required");
    setBusy(true);
    try {
      const payload = {
        ...form,
        rate: parseFloat(form.rate) || 0,
        gst: parseFloat(form.gst) || 0,
      };
      if (editId) {
        await onUpdateProduct(editId, payload);
        setMsg("Product updated in MongoDB!");
      } else {
        await onCreateProduct(payload);
        setMsg("Product saved to MongoDB catalog!");
      }
      setForm(blank());
      setEditId(null);
    } catch (err) {
      setMsg("Error: " + (err.message || "Failed to save product"));
    } finally {
      setBusy(false);
    }
  };

  const edit = (p) => {
    setForm({
      name: p.name || "",
      code: p.code || "",
      category: p.category || "ACCESSORIES",
      categoryKey: p.categoryKey || "",
      hsn: p.hsn || "8415",
      unit: p.unit || "Nos",
      rate: p.rate || 0,
      gst: p.gst ?? 18,
      taxIncl: !!p.taxIncl,
      italic: !!p.italic,
    });
    setEditId(p._id || p.id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const del = async (id) => {
    if (!confirm("Delete this product from catalog?")) return;
    try {
      await onDeleteProduct(id);
      setMsg("Product deleted.");
    } catch (err) {
      setMsg("Error: " + err.message);
    }
  };

  const patch = async (p, k, v) => {
    try {
      const id = p._id || p.id;
      const val = k === "rate" || k === "gst" ? parseFloat(v) || 0 : v;
      await onUpdateProduct(id, { ...p, [k]: val });
    } catch (err) {
      setMsg("Error updating product: " + err.message);
    }
  };

  const doImport = async (text, replace) => {
    const list = productsFromCSV(text);
    if (!list.length) return setMsg("No valid rows found – needs at least a name column");
    setBusy(true);
    try {
      if (replace) {
        await onReplaceProducts(list);
      } else {
        await onBulkAddProducts(list);
      }
      setMsg(`Imported ${list.length} products to MongoDB!`);
      setBulk("");
    } catch (err) {
      setMsg("Import error: " + err.message);
    } finally {
      setBusy(false);
    }
  };

  const onFile = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    file.text().then((t) => doImport(t, false));
    e.target.value = "";
  };

  const downloadTemplate = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([CSV_TEMPLATE], { type: "text/csv" }));
    a.download = "products-template.csv";
    a.click();
  };

  const shown = products.filter((p) =>
    (p.name + (p.code || "") + (p.category || "")).toLowerCase().includes(q.toLowerCase())
  );

  const preview = calcLine({
    qty: 1,
    rate: form.rate,
    disc: 0,
    gst: form.gst,
    taxIncl: form.taxIncl,
  });

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Product Catalog — {companyName}</h1>
          <p>
            Stored per company in MongoDB. Add items individually or bulk import via CSV to use on invoices &amp; POs.
          </p>
        </div>
        {canReset && (
          <button className="btn ghost" onClick={onReset}>
            ↺ Restore Seed Catalog
          </button>
        )}
      </div>

      {msg && (
        <div className="note" onClick={() => setMsg("")}>
          {msg} ✕
        </div>
      )}

      {/* Add / Edit Form */}
      <div className="card">
        <h2>{editId ? "Edit Product" : "Add Product to Master Catalog"}</h2>
        <div className="grid4">
          <label className="span2">
            Product Description * (multi-line supported)
            <textarea
              rows="2"
              value={form.name}
              onChange={f("name")}
              placeholder="e.g. AJG108JATAH - 12 HP - VC5"
            />
          </label>
          <label>
            Model No. / Code
            <input value={form.code} onChange={f("code")} placeholder="e.g. AJG108JATAH" />
          </label>
          <label>
            Category Group
            <input
              value={form.category}
              onChange={f("category")}
              placeholder="e.g. OUT DOOR UNITS"
              list="cat-options"
            />
          </label>
          <label>
            Section Key
            <input
              value={form.categoryKey}
              onChange={f("categoryKey")}
              placeholder="A. / B. / C."
            />
          </label>
          <label>
            HSN / SAC Code
            <input value={form.hsn} onChange={f("hsn")} placeholder="8415" />
          </label>
          <label>
            Unit
            <select value={form.unit} onChange={f("unit")}>
              {UNITS.map((u) => (
                <option key={u}>{u}</option>
              ))}
            </select>
          </label>
          <label>
            Unit Rate (₹)
            <input
              type="number"
              min="0"
              step="any"
              value={form.rate}
              onChange={f("rate")}
            />
          </label>
          <label>
            GST Rate
            <select value={form.gst} onChange={f("gst")}>
              {GST_RATES.map((r) => (
                <option key={r} value={r}>
                  {r}%
                </option>
              ))}
            </select>
          </label>
          <div className="span2 calc">
            Per 1 {form.unit}: Taxable <b>{inr(preview.taxable)}</b> + GST ({form.gst}%){" "}
            <b>{inr(preview.tax)}</b> = Total <b>{inr(preview.total)}</b>
          </div>
          <label className="check">
            <input type="checkbox" checked={form.italic} onChange={f("italic")} />
            Italic text on PO
          </label>
        </div>

        <datalist id="cat-options">
          <option value="OUT DOOR UNITS" />
          <option value="INDOOR UNITS" />
          <option value="ACCESSORIES" />
          <option value="A. Outdoor Units" />
          <option value="B. Indoor Units" />
          <option value="C. Accessories" />
        </datalist>

        <div className="actions" style={{ marginTop: 12 }}>
          <button className="btn primary" onClick={submit} disabled={busy}>
            {busy ? "Saving..." : editId ? "Update Product" : "+ Add Product"}
          </button>
          {editId && (
            <button
              className="btn ghost"
              onClick={() => {
                setForm(blank());
                setEditId(null);
              }}
            >
              Cancel
            </button>
          )}
        </div>
      </div>

      {/* Bulk Import */}
      <div className="card">
        <h2>Bulk Import Products (CSV)</h2>
        <p className="hint" style={{ marginTop: 0 }}>
          Columns: <code>name, code, category, hsn, unit, rate, gst, taxIncl</code>.
        </p>
        <div className="actions">
          <button className="btn" onClick={downloadTemplate}>
            ⬇ Download CSV Template
          </button>
          <button className="btn primary" onClick={() => fileRef.current.click()}>
            ⬆ Upload CSV File
          </button>
          <input ref={fileRef} type="file" accept=".csv,text/csv,.txt" hidden onChange={onFile} />
        </div>
        <textarea
          rows="2"
          style={{ marginTop: 10 }}
          value={bulk}
          onChange={(e) => setBulk(e.target.value)}
          placeholder='Or paste CSV rows: "AJG108JATAH - 12 HP - VC5","AJG108JATAH","OUT DOOR UNITS","8415","Nos",245000,18,no'
        />
        <div className="actions" style={{ marginTop: 8 }}>
          <button
            className="btn"
            disabled={!bulk.trim() || busy}
            onClick={() => doImport(bulk, false)}
          >
            Append Pasted Rows
          </button>
          <button
            className="btn danger"
            disabled={!bulk.trim() || busy}
            onClick={() =>
              confirm("Replace entire catalog for this company?") && doImport(bulk, true)
            }
          >
            Replace Catalog
          </button>
        </div>
      </div>

      {/* Catalog Table */}
      <div className="card">
        <div className="row-between">
          <h2>All Products ({products.length})</h2>
          <input
            className="search"
            placeholder="Search by name, code or category…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <div className="table-wrap">
          <table className="grid-tbl">
            <thead>
              <tr>
                <th>Description</th>
                <th>Model No.</th>
                <th>Category</th>
                <th>Unit</th>
                <th>Rate (₹)</th>
                <th>GST</th>
                <th className="r">Unit Total (₹)</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {shown.map((p) => {
                const pid = p._id || p.id;
                return (
                  <tr key={pid}>
                    <td style={{ whiteSpace: "pre-line", minWidth: 200 }}>{p.name}</td>
                    <td>
                      <b>{p.code || "—"}</b>
                    </td>
                    <td>
                      {p.categoryKey ? `${p.categoryKey} ` : ""}
                      {p.category}
                    </td>
                    <td>{p.unit}</td>
                    <td>
                      <input
                        type="number"
                        step="any"
                        defaultValue={p.rate}
                        onBlur={(e) => {
                          if (Number(e.target.value) !== Number(p.rate)) {
                            patch(p, "rate", e.target.value);
                          }
                        }}
                        style={{ width: 95 }}
                      />
                    </td>
                    <td>{p.gst}%</td>
                    <td className="r bold">
                      {inr(
                        calcLine({
                          qty: 1,
                          rate: p.rate,
                          disc: 0,
                          gst: p.gst,
                          taxIncl: p.taxIncl,
                        }).total
                      )}
                    </td>
                    <td className="nowrap">
                      <button className="btn sm" onClick={() => edit(p)}>
                        Edit
                      </button>{" "}
                      <button className="btn sm danger" onClick={() => del(pid)}>
                        ✕
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!shown.length && <p className="hint">No products yet for this company.</p>}
        </div>
      </div>
    </div>
  );
}
