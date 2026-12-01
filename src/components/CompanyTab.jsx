import { useState } from "react";
import { STATES } from "../data.js";
import { uid } from "../utils.js";

const THEMES = [
  "#c62828", // Glam Sugga Crimson
  "#006837", // Forest green (Rasan Agro)
  "#1b7a3e",
  "#0f766e", // Teal
  "#1d4ed8", // Blue
  "#1f2a44", // Navy
  "#b45309", // Amber
];

const TABLE_BG_SWATCHES = [
  "#b7dde8", // Glam Sugga Cyan
  "#d1fae5", // Soft Mint
  "#dbeafe", // Soft Blue
  "#fef3c7", // Soft Amber
  "#fee2e2", // Soft Rose
  "#e2e8f0", // Soft Slate
];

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

export default function CompanyTab({
  company,
  buyer,
  setBuyer,
  vendor,
  setVendor,
  signatories,
  setSignatories,
  templateType,
  setTemplateType,
  templateConfig,
  setTemplateConfig,
  onSaveCompany,
  onReset,
  onDeleteCompany,
  canDelete,
}) {
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");

  const b = (k) => (e) => setBuyer({ ...buyer, [k]: e.target.value });
  const v = (k) => (e) => setVendor({ ...vendor, [k]: e.target.value });
  const cfg = (k) => (e) => {
    const val = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    setTemplateConfig({ ...templateConfig, [k]: val });
  };

  const updSig = (id, k, val) => {
    setSignatories(signatories.map((s) => (s.id === id ? { ...s, [k]: val } : s)));
  };

  const removeSig = (id) => {
    if (signatories.length <= 1) {
      alert("At least one signatory is required.");
      return;
    }
    setSignatories(signatories.filter((s) => s.id !== id));
  };

  const addSig = () => {
    const todayStr = new Date().toLocaleDateString("en-GB");
    setSignatories([
      ...signatories,
      {
        id: uid(),
        role: "Approved by",
        dept: "Authorised Signatory",
        name: "New Signatory",
        date: todayStr,
        sigImg: "",
      },
    ]);
  };

  const handleSigUpload = (id, file) => {
    if (!file) return;
    fileToDataUrl(file, 600, (dataUrl) => updSig(id, "sigImg", dataUrl));
  };

  const handleSave = async () => {
    setSaving(true);
    setSavedMsg("");
    try {
      await onSaveCompany();
      setSavedMsg("Company profile & invoice design saved to MongoDB!");
      setTimeout(() => setSavedMsg(""), 3000);
    } catch (err) {
      alert(err.message || "Failed to save company");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Company Profile &amp; Invoice Designer</h1>
          <p>
            Customize <b>{buyer.name}</b>&apos;s branding, logo, invoice template layout, colors, letterhead, and signatories. Changes save to MongoDB.
          </p>
        </div>
        <div className="actions">
          {company?.seedKey && (
            <button className="btn ghost" onClick={onReset}>
              ↺ Reset Seed Data
            </button>
          )}
          {canDelete && (
            <button className="btn danger" onClick={onDeleteCompany}>
              Delete Company
            </button>
          )}
          <button className="btn primary" onClick={handleSave} disabled={saving}>
            {saving ? "Saving..." : "💾 Save Company & Design"}
          </button>
        </div>
      </div>

      {savedMsg && (
        <div className="note" onClick={() => setSavedMsg("")}>
          ✔ {savedMsg}
        </div>
      )}

      <div className="two-col">
        {/* Left column: Company Details + Template Designer */}
        <div>
          <div className="card">
            <h2>1. Invoice / PO Design Template</h2>
            <p className="hint" style={{ marginTop: 0, marginBottom: 10 }}>
              Any company can use and customize either template to design their own Purchase Order or Tax Invoice.
            </p>
            <div className="tpl-picker">
              <button
                type="button"
                className={"tpl-opt" + (templateType === "glam_po" ? " active" : "")}
                onClick={() => setTemplateType("glam_po")}
              >
                <b>1-Page Equipment BOQ Format</b>
                <small>
                  Glam Sugga official style: letterhead logo, categorized BOQ with qty subtotals, GST, terms, billing &amp; delivery details
                </small>
              </button>
              <button
                type="button"
                className={"tpl-opt" + (templateType === "detailed_4page_po" ? " active" : "")}
                onClick={() => setTemplateType("detailed_4page_po")}
              >
                <b>4-Page Capital Goods Format</b>
                <small>
                  Rasan Agro official style: 4-page PO with price schedule, BOQ, Part B installation, scope matrix, clauses &amp; multi-signatures
                </small>
              </button>
            </div>

            <div className="grid2" style={{ marginTop: 12 }}>
              <label>
                Document Title
                <input
                  value={templateConfig.documentTitle || "PURCHASE ORDER"}
                  onChange={cfg("documentTitle")}
                  placeholder="PURCHASE ORDER / TAX INVOICE"
                />
              </label>
              <label>
                Currency Code
                <input
                  value={templateConfig.currencyCode || "INR"}
                  onChange={cfg("currencyCode")}
                />
              </label>
              <label>
                Table Header Tint (1-Page Template)
                <div className="swatches" style={{ marginTop: 4 }}>
                  {TABLE_BG_SWATCHES.map((c) => (
                    <button
                      type="button"
                      key={c}
                      className={"sw" + (templateConfig.tableHeaderBg === c ? " on" : "")}
                      style={{ background: c }}
                      onClick={() => setTemplateConfig({ ...templateConfig, tableHeaderBg: c })}
                    />
                  ))}
                  <input
                    type="color"
                    value={templateConfig.tableHeaderBg || "#b7dde8"}
                    onChange={cfg("tableHeaderBg")}
                    className="colorpick"
                  />
                </div>
              </label>
              <label>
                Grand Total Row Tint
                <div className="swatches" style={{ marginTop: 4 }}>
                  {["#c5e0b4", "#bbf7d0", "#bfdbfe", "#fde68a", "#fecaca"].map((c) => (
                    <button
                      type="button"
                      key={c}
                      className={"sw" + (templateConfig.grandTotalBg === c ? " on" : "")}
                      style={{ background: c }}
                      onClick={() => setTemplateConfig({ ...templateConfig, grandTotalBg: c })}
                    />
                  ))}
                  <input
                    type="color"
                    value={templateConfig.grandTotalBg || "#c5e0b4"}
                    onChange={cfg("grandTotalBg")}
                    className="colorpick"
                  />
                </div>
              </label>

              <label className="check">
                <input
                  type="checkbox"
                  checked={templateConfig.showLetterheadBar !== false}
                  onChange={cfg("showLetterheadBar")}
                />
                Show Left Letterhead Accent Bar
              </label>
              <label className="check">
                <input
                  type="checkbox"
                  checked={templateConfig.showSecondaryBrand !== false}
                  onChange={cfg("showSecondaryBrand")}
                />
                Show Secondary Brand Badge (Right)
              </label>
              <label className="check">
                <input
                  type="checkbox"
                  checked={templateConfig.showFooterStrip !== false}
                  onChange={cfg("showFooterStrip")}
                />
                Show Letterhead Footer Strip
              </label>
              <label className="check">
                <input
                  type="checkbox"
                  checked={templateConfig.showStampBox !== false}
                  onChange={cfg("showStampBox")}
                />
                Show Company Stamp / Signatory
              </label>
            </div>
          </div>

          <div className="card">
            <h2>2. Company Details (Issuing Company)</h2>
            <div className="grid2">
              <label className="full">
                Company Name
                <input value={buyer.name || ""} onChange={b("name")} />
              </label>
              <label>
                Subtitle / Gallery Header
                <input
                  value={buyer.subtitle || ""}
                  onChange={b("subtitle")}
                  placeholder="e.g. GENERAL AIRSTAGE GALLERY"
                />
              </label>
              <label>
                Secondary Brand Badge
                <input
                  value={buyer.secondaryBrand || ""}
                  onChange={b("secondaryBrand")}
                  placeholder="e.g. GENERAL"
                />
              </label>
              <label>
                GSTIN
                <input value={buyer.gstin || ""} onChange={b("gstin")} />
              </label>
              <label>
                PAN
                <input value={buyer.pan || ""} onChange={b("pan")} />
              </label>
              <label className="full">
                Billing Address
                <textarea rows="2" value={buyer.addr || ""} onChange={b("addr")} />
              </label>
              <label className="full">
                Footer Shop / Branch Address
                <input
                  value={buyer.shopAddr || ""}
                  onChange={b("shopAddr")}
                  placeholder="Displayed on letterhead footer"
                />
              </label>
              <label>
                State
                <select value={buyer.state || "Bihar"} onChange={b("state")}>
                  {STATES.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <label>
                State Code
                <input value={buyer.stateCode || "10"} onChange={b("stateCode")} />
              </label>
              <label>
                Primary Phone / Mobile
                <input value={buyer.phone || ""} onChange={b("phone")} />
              </label>
              <label>
                Footer Contact Numbers
                <input value={buyer.altPhones || ""} onChange={b("altPhones")} />
              </label>
              <label>
                Email
                <input value={buyer.email || ""} onChange={b("email")} />
              </label>
              <label>
                Website
                <input value={buyer.website || ""} onChange={b("website")} />
              </label>
              <label className="full">
                Bottom Letterhead Tagline
                <input
                  value={buyer.tagline || ""}
                  onChange={b("tagline")}
                  placeholder="e.g. ONE STOP SOLUTION FOR ALL BUILDING MATERIAL & HOME APPLIANCES"
                />
              </label>
            </div>
          </div>

          <div className="card">
            <h2>3. Default Vendor / Counterparty Details</h2>
            <div className="grid2">
              <label className="full">
                Vendor / Supplier Name
                <input value={vendor.name || ""} onChange={v("name")} />
              </label>
              <label className="full">
                Branch / Subtitle
                <input value={vendor.sub || ""} onChange={v("sub")} />
              </label>
              <label>
                Vendor GSTIN
                <input value={vendor.gstin || ""} onChange={v("gstin")} />
              </label>
              <label>
                Vendor Phone
                <input value={vendor.phone || ""} onChange={v("phone")} />
              </label>
              <label className="full">
                Vendor Address
                <textarea rows="2" value={vendor.addr || ""} onChange={v("addr")} />
              </label>
              <label className="full" style={{ borderTop: "1px solid #eee", paddingTop: 8 }}>
                Bank Beneficiary Name
                <input value={vendor.bankBeneficiary || ""} onChange={v("bankBeneficiary")} />
              </label>
              <label>
                Bank Name
                <input value={vendor.bankName || ""} onChange={v("bankName")} />
              </label>
              <label>
                Bank Account Number
                <input value={vendor.bankAccount || ""} onChange={v("bankAccount")} />
              </label>
              <label>
                IFSC Code
                <input value={vendor.bankIfsc || ""} onChange={v("bankIfsc")} />
              </label>
            </div>
          </div>
        </div>

        {/* Right column: Logo, Stamp, Theme & Signatories */}
        <div>
          <div className="card">
            <h2>Company Logo</h2>
            <div className="logo-box">
              {buyer.logo ? (
                <img src={buyer.logo} alt="Company Logo" />
              ) : (
                <span>No Logo Uploaded</span>
              )}
            </div>
            <div className="actions" style={{ marginTop: 12 }}>
              <label className="btn primary filebtn">
                Upload New Logo
                <input
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(e) =>
                    e.target.files[0] &&
                    fileToDataUrl(e.target.files[0], 600, (logo) =>
                      setBuyer({ ...buyer, logo })
                    )
                  }
                />
              </label>
              {buyer.logo && (
                <button
                  className="btn ghost"
                  onClick={() => setBuyer({ ...buyer, logo: "" })}
                >
                  Remove Logo
                </button>
              )}
            </div>
          </div>

          <div className="card">
            <h2>Company Rubber Stamp / Signature (1-Page PO)</h2>
            <div className="logo-box" style={{ height: 96 }}>
              {buyer.stampImg ? (
                <img src={buyer.stampImg} alt="Stamp" style={{ maxHeight: 80 }} />
              ) : (
                <span className="hint" style={{ margin: 0 }}>
                  Default digital Authorised Signatory block will appear (or upload stamp image)
                </span>
              )}
            </div>
            <div className="actions" style={{ marginTop: 10 }}>
              <label className="btn filebtn">
                Upload Stamp / Signature
                <input
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(e) =>
                    e.target.files[0] &&
                    fileToDataUrl(e.target.files[0], 500, (stampImg) =>
                      setBuyer({ ...buyer, stampImg })
                    )
                  }
                />
              </label>
              {buyer.stampImg && (
                <button
                  className="btn ghost"
                  onClick={() => setBuyer({ ...buyer, stampImg: "" })}
                >
                  Clear Stamp
                </button>
              )}
            </div>
          </div>

          <div className="card">
            <h2>Primary Brand Color</h2>
            <p className="hint" style={{ marginTop: 0 }}>
              Used for letterhead accent bars, headers, banners, and highlights:
            </p>
            <div className="swatches">
              {THEMES.map((c) => (
                <button
                  type="button"
                  key={c}
                  className={"sw" + (buyer.theme === c ? " on" : "")}
                  style={{ background: c }}
                  onClick={() => setBuyer({ ...buyer, theme: c })}
                  title={c}
                />
              ))}
              <input
                type="color"
                value={buyer.theme || "#c62828"}
                onChange={(e) => setBuyer({ ...buyer, theme: e.target.value })}
                className="colorpick"
                title="Custom Color"
              />
            </div>
          </div>

          {/* Dynamic Signatories (used on 4-Page PO) */}
          <div className="card">
            <div className="row-between">
              <h2>Authorised Signatories ({signatories.length})</h2>
              <button className="btn sm primary" onClick={addSig}>
                + Add Signatory
              </button>
            </div>
            <p className="hint" style={{ marginTop: 0 }}>
              Appears on Page 4 of the 4-Page Capital Goods PO template.
            </p>

            <div className="sig-editor-list">
              {signatories.map((s, index) => (
                <div key={s.id || index} className="sig-editor-card">
                  <div className="sig-editor-top">
                    <span className="sig-badge">Signatory #{index + 1}</span>
                    <button
                      className="btn sm danger"
                      title="Remove Signatory"
                      onClick={() => removeSig(s.id)}
                    >
                      ✕ Remove
                    </button>
                  </div>

                  <div className="grid2" style={{ marginTop: 6 }}>
                    <label>
                      Role Title
                      <input
                        value={s.role}
                        onChange={(e) => updSig(s.id, "role", e.target.value)}
                      />
                    </label>
                    <label>
                      Department / Designation
                      <input
                        value={s.dept}
                        onChange={(e) => updSig(s.id, "dept", e.target.value)}
                      />
                    </label>
                    <label>
                      Full Name
                      <input
                        value={s.name}
                        onChange={(e) => updSig(s.id, "name", e.target.value)}
                      />
                    </label>
                    <label>
                      Date
                      <input
                        value={s.date}
                        onChange={(e) => updSig(s.id, "date", e.target.value)}
                      />
                    </label>
                  </div>

                  <div className="sig-upload-box">
                    <div className="sig-thumb-preview">
                      {s.sigImg ? (
                        <img src={s.sigImg} alt="Signature" className="sig-thumb-img" />
                      ) : (
                        <span className="sig-thumb-empty">No signature image</span>
                      )}
                    </div>
                    <div className="actions">
                      <label className="btn sm filebtn">
                        Upload Signature
                        <input
                          type="file"
                          accept="image/*"
                          hidden
                          onChange={(e) =>
                            e.target.files[0] && handleSigUpload(s.id, e.target.files[0])
                          }
                        />
                      </label>
                      {s.sigImg && (
                        <button
                          className="btn sm ghost"
                          onClick={() => updSig(s.id, "sigImg", "")}
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
