import { useState } from "react";
import { STATES } from "../data.js";

function fileToDataUrl(file, maxDimension, cb) {
  const r = new FileReader();
  r.onload = () => {
    const img = new Image();
    img.onload = () => {
      const s = Math.min(1, maxDimension / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = img.width * s;
      c.height = img.height * s;
      const ctx = c.getContext("2d");
      ctx.drawImage(img, 0, 0, c.width, c.height);
      cb(c.toDataURL("image/png"));
    };
    img.src = r.result;
  };
  r.readAsDataURL(file);
}

const PRESET_THEMES = [
  { label: "Glam Red", theme: "#c62828", tableBg: "#b7dde8" },
  { label: "Forest Green", theme: "#006837", tableBg: "#d1fae5" },
  { label: "Royal Blue", theme: "#1d4ed8", tableBg: "#dbeafe" },
  { label: "Deep Teal", theme: "#0f766e", tableBg: "#ccfbf1" },
  { label: "Navy Slate", theme: "#1e293b", tableBg: "#e2e8f0" },
  { label: "Warm Amber", theme: "#b45309", tableBg: "#fef3c7" },
];

export default function NewCompanyModal({ open, onClose, onCreate }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    name: "",
    subtitle: "",
    tagline: "",
    gstin: "",
    pan: "",
    phone: "",
    email: "",
    website: "",
    addr: "",
    state: "Bihar",
    stateCode: "10",
    logo: "",
    templateType: "detailed_4page_po",
    documentTitle: "PURCHASE ORDER",
    theme: "#006837",
    tableHeaderBg: "#d1fae5",
  });

  if (!open) return null;

  const upd = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setError("Company name is required.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await onCreate({
        name: form.name.trim(),
        subtitle: form.subtitle.trim(),
        tagline: form.tagline.trim(),
        gstin: form.gstin.trim(),
        pan: form.pan.trim(),
        phone: form.phone.trim(),
        altPhones: form.phone.trim(),
        email: form.email.trim(),
        website: form.website.trim(),
        addr: form.addr.trim(),
        shopAddr: form.addr.trim(),
        state: form.state,
        stateCode: form.stateCode,
        logo: form.logo,
        theme: form.theme,
        accent: form.tableHeaderBg,
        templateType: form.templateType,
        templateConfig: {
          documentTitle: form.documentTitle || "PURCHASE ORDER",
          tableHeaderBg: form.tableHeaderBg,
          grandTotalBg: "#c5e0b4",
          showLetterheadBar: true,
          showSecondaryBrand: false,
          showFooterStrip: true,
          showStampBox: true,
        },
      });
      setForm({
        name: "",
        subtitle: "",
        tagline: "",
        gstin: "",
        pan: "",
        phone: "",
        email: "",
        website: "",
        addr: "",
        state: "Bihar",
        stateCode: "10",
        logo: "",
        templateType: "glam_po",
        documentTitle: "PURCHASE ORDER",
        theme: "#1d4ed8",
        tableHeaderBg: "#dbeafe",
      });
      onClose();
    } catch (err) {
      setError(err.message || "Failed to create company");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <h2>Add New Company Workspace</h2>
            <p className="hint" style={{ margin: 0 }}>
              Create an independent company profile in MongoDB with its own logo, invoice design, products, and saved PDFs.
            </p>
          </div>
          <button className="x" onClick={onClose}>
            ×
          </button>
        </div>

        {error && (
          <div className="note" style={{ background: "#fee2e2", color: "#991b1b" }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="grid2">
            <label className="full">
              Company Name *
              <input
                value={form.name}
                onChange={upd("name")}
                placeholder="e.g. Apex HVAC Solutions Pvt. Ltd."
                required
              />
            </label>
            <label>
              Subtitle / Gallery / Branch
              <input
                value={form.subtitle}
                onChange={upd("subtitle")}
                placeholder="e.g. AUTHORISED DEALER"
              />
            </label>
            <label>
              Default Document Title
              <select value={form.documentTitle} onChange={upd("documentTitle")}>
                <option value="PURCHASE ORDER">PURCHASE ORDER</option>
                <option value="TAX INVOICE">TAX INVOICE</option>
                <option value="PROFORMA INVOICE">PROFORMA INVOICE</option>
                <option value="QUOTATION">QUOTATION</option>
              </select>
            </label>
            <label className="full">
              Invoice / PO Design Template
              <div className="tpl-picker">
                <button
                  type="button"
                  className={"tpl-opt" + (form.templateType === "glam_po" ? " active" : "")}
                  onClick={() => setForm({ ...form, templateType: "glam_po" })}
                >
                  <b>1-Page Equipment BOQ Format</b>
                  <small>Compact letterhead, categorized BOQ, terms, billing &amp; delivery boxes (Glam Sugga style)</small>
                </button>
                <button
                  type="button"
                  className={"tpl-opt" + (form.templateType === "detailed_4page_po" ? " active" : "")}
                  onClick={() => setForm({ ...form, templateType: "detailed_4page_po" })}
                >
                  <b>4-Page Capital Goods Format</b>
                  <small>Executive summary, BOQ, Part B installation, scope matrix, terms &amp; multi-signatories</small>
                </button>
              </div>
            </label>
            <label>
              GSTIN
              <input value={form.gstin} onChange={upd("gstin")} placeholder="10XXXXX0000X1Z5" />
            </label>
            <label>
              Phone / Mobile
              <input value={form.phone} onChange={upd("phone")} placeholder="+91-9876543210" />
            </label>
            <label>
              State
              <select value={form.state} onChange={upd("state")}>
                {STATES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label>
              Website
              <input value={form.website} onChange={upd("website")} placeholder="www.company.com" />
            </label>
            <label className="full">
              Address
              <textarea
                rows="2"
                value={form.addr}
                onChange={upd("addr")}
                placeholder="Full office / billing address"
              />
            </label>
            <label className="full">
              Footer Tagline (Optional)
              <input
                value={form.tagline}
                onChange={upd("tagline")}
                placeholder="e.g. COMPLETE HVAC & BUILDING SOLUTIONS"
              />
            </label>

            <label>
              Brand Theme Color
              <div className="swatches" style={{ marginTop: 4 }}>
                {PRESET_THEMES.map((p) => (
                  <button
                    type="button"
                    key={p.theme}
                    className={"sw" + (form.theme === p.theme ? " on" : "")}
                    style={{ background: p.theme }}
                    title={p.label}
                    onClick={() =>
                      setForm({ ...form, theme: p.theme, tableHeaderBg: p.tableBg })
                    }
                  />
                ))}
                <input
                  type="color"
                  value={form.theme}
                  onChange={(e) => setForm({ ...form, theme: e.target.value })}
                  className="colorpick"
                />
              </div>
            </label>

            <label>
              Company Logo (Optional)
              <div className="actions" style={{ marginTop: 4, alignItems: "center" }}>
                <label className="btn sm">
                  Upload Logo
                  <input
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={(e) =>
                      e.target.files[0] &&
                      fileToDataUrl(e.target.files[0], 500, (logo) =>
                        setForm((prev) => ({ ...prev, logo }))
                      )
                    }
                  />
                </label>
                {form.logo && (
                  <img
                    src={form.logo}
                    alt="Preview"
                    style={{ height: 32, maxWidth: 90, objectFit: "contain" }}
                  />
                )}
              </div>
            </label>
          </div>

          <div className="actions" style={{ justifyContent: "flex-end", marginTop: 16 }}>
            <button type="button" className="btn ghost" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn primary" disabled={saving}>
              {saving ? "Creating..." : "Create Company"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
