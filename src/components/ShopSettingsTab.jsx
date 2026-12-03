import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Eye, Settings } from "lucide-react";
import { api, resolveAssetUrl } from "../api.js";
import BillPreview from "./BillPreview.jsx";
import ScaledPreviewFrame from "./ScaledPreviewFrame.jsx";
import { toPaise } from "../utils/money.js";

const SAMPLE_CALC = {
  items: [
    { name: "Sample Item", nameHindi: "नमूना सामान", hsn: "4802", qty: 2, unit: "Nos", rate: 10000, gstPercent: 18, total: 23600 },
  ],
  subtotal: 20000,
  taxBreakdown: { cgst: 1800, sgst: 1800, igst: 0, totalTax: 3600 },
  total: 23600,
};

export default function ShopSettingsTab({ shop, userRole, onShopUpdated, onReloadAll }) {
  const { t } = useTranslation();
  const [form, setForm] = useState({
    name: shop?.name || "",
    tagline: shop?.tagline || "",
    phone: shop?.phone || "",
    email: shop?.email || "",
    address: shop?.address || "",
    state: shop?.state || "Bihar",
    stateCode: shop?.stateCode || "10",
    gstEnabled: Boolean(shop?.gstEnabled),
    gstin: shop?.gstin || "",
    billSettings: {
      preset: shop?.billSettings?.preset || "simple_shop",
      secondaryPhone: shop?.billSettings?.secondaryPhone || "",
      invoicePrefix: shop?.billSettings?.invoicePrefix || "",
      logoUrl: shop?.billSettings?.logoUrl || "",
      signatureUrl: shop?.billSettings?.signatureUrl || "",
      stampUrl: shop?.billSettings?.stampUrl || "",
      accentColor: shop?.billSettings?.accentColor || "#0f766e",
      secondaryColor: shop?.billSettings?.secondaryColor || "#e0f2fe",
      fontSize: shop?.billSettings?.fontSize || "md",
      paperSize: shop?.billSettings?.paperSize || "A4",
      printLanguage: shop?.billSettings?.printLanguage || "both",
      upiId: shop?.billSettings?.upiId || "",
      qrImageUrl: shop?.billSettings?.qrImageUrl || "",
      showUpiQr: shop?.billSettings?.showUpiQr ?? true,
      showBankDetails: shop?.billSettings?.showBankDetails ?? true,
      showSignature: shop?.billSettings?.showSignature ?? true,
      showStamp: shop?.billSettings?.showStamp ?? false,
      footerText: shop?.billSettings?.footerText || "",
      terms: shop?.billSettings?.terms || [],
      bank: shop?.billSettings?.bank || {},
      columns: shop?.billSettings?.columns || { hsn: true, discount: false, gst: true, unit: true },
      columnLabels: shop?.billSettings?.columnLabels || {},
      fieldLabels: shop?.billSettings?.fieldLabels || {},
      customFields: shop?.billSettings?.customFields || [],
      signatories: shop?.billSettings?.signatories || [],
      extraPages: shop?.billSettings?.extraPages || [],
    },
  });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [mobilePane, setMobilePane] = useState("form"); // form | preview

  if (userRole !== "owner") {
    return <div className="card alert-warn">{t("settings.ownerOnly")}</div>;
  }

  const updSettings = (patch) =>
    setForm((p) => ({ ...p, billSettings: { ...p.billSettings, ...patch } }));

  const updCol = (k, val) =>
    updSettings({ columns: { ...form.billSettings.columns, [k]: val } });

  const updColLabel = (k, val) =>
    updSettings({ columnLabels: { ...(form.billSettings.columnLabels || {}), [k]: val } });

  const updFieldLabel = (k, val) =>
    updSettings({ fieldLabels: { ...(form.billSettings.fieldLabels || {}), [k]: val } });

  const updCustomField = (idx, keyOrVal, val) => {
    const next = [...(form.billSettings.customFields || [])];
    next[idx] = { ...next[idx], [keyOrVal]: val };
    updSettings({ customFields: next });
  };

  const addCustomField = () => {
    updSettings({
      customFields: [...(form.billSettings.customFields || []), { key: "", value: "" }],
    });
  };

  const removeCustomField = (idx) => {
    updSettings({
      customFields: (form.billSettings.customFields || []).filter((_, i) => i !== idx),
    });
  };

  const addSignatory = () => {
    updSettings({
      signatories: [
        ...(form.billSettings.signatories || []),
        { role: "Authorised Signatory", dept: "", name: "", signatureUrl: "" },
      ],
    });
  };

  const updSignatory = (idx, field, val) => {
    const next = [...(form.billSettings.signatories || [])];
    next[idx] = { ...next[idx], [field]: val };
    updSettings({ signatories: next });
  };

  const removeSignatory = (idx) => {
    updSettings({
      signatories: (form.billSettings.signatories || []).filter((_, i) => i !== idx),
    });
  };

  const uploadSigImg = async (idx, file) => {
    if (!file) return;
    try {
      const { url } = await api.uploadAsset(file);
      updSignatory(idx, "signatureUrl", url);
    } catch (e) {
      setErr(e.message);
    }
  };

  const addExtraPage = () => {
    updSettings({
      extraPages: [
        ...(form.billSettings.extraPages || []),
        { title: `Page ${(form.billSettings.extraPages?.length || 0) + 2}: Terms & Scope`, content: "" },
      ],
    });
  };

  const updExtraPage = (idx, field, val) => {
    const next = [...(form.billSettings.extraPages || [])];
    next[idx] = { ...next[idx], [field]: val };
    updSettings({ extraPages: next });
  };

  const removeExtraPage = (idx) => {
    updSettings({
      extraPages: (form.billSettings.extraPages || []).filter((_, i) => i !== idx),
    });
  };

  const uploadImg = async (field, file) => {
    if (!file) return;
    try {
      const { url } = await api.uploadAsset(file);
      updSettings({ [field]: url });
    } catch (e) {
      setErr(e.message);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErr("");
    setMsg("");
    try {
      const updated = await api.updateShop(form);
      onShopUpdated(updated);
      setMsg(t("settings.saved"));
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSeedGlamSugga = async () => {
    setSaving(true);
    setErr("");
    setMsg("");
    try {
      const res = await api.seedGlamSugga();
      onShopUpdated(res.shop);
      setForm((prev) => ({
        ...prev,
        gstEnabled: res.shop.gstEnabled,
        gstin: res.shop.gstin || prev.gstin,
        address: res.shop.address || prev.address,
        billSettings: { ...prev.billSettings, ...(res.shop.billSettings || {}) },
      }));
      await onReloadAll?.();
      setMsg(`Loaded Glam Sugga 4-Page PO preset & ${res.addedProducts} products!`);
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="stack-md">
      <div className="mobile-pane-switch">
        <button
          type="button"
          className={`subtab-btn ${mobilePane === "form" ? "active" : ""}`}
          onClick={() => setMobilePane("form")}
        >
          <Settings size={16} /> Edit Design
        </button>
        <button
          type="button"
          className={`subtab-btn ${mobilePane === "preview" ? "active" : ""}`}
          onClick={() => setMobilePane("preview")}
        >
          <Eye size={16} /> Live Preview
        </button>
      </div>

      <div className={`billing-grid mobile-pane-${mobilePane}`}>
        <form className="billing-form card stack-md" onSubmit={handleSave}>
        <div className="row-between" style={{ flexWrap: "wrap" }}>
          <h3>{t("settings.title")}</h3>
          <button
            type="button"
            className="btn-secondary-sm"
            disabled={saving}
            onClick={handleSeedGlamSugga}
          >
            ⚡ Load Glam Sugga Products &amp; 4-Page PO
          </button>
        </div>
        {err && <div className="alert-error">{err}</div>}
        {msg && <div className="alert-info">{msg}</div>}

        <label className="field">
          <span>Shop Name</span>
          <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </label>
        <div className="row-2">
          <label className="field">
            <span>Primary Phone</span>
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </label>
          <label className="field">
            <span>Secondary Phone</span>
            <input
              value={form.billSettings.secondaryPhone || ""}
              onChange={(e) => updSettings({ secondaryPhone: e.target.value })}
              placeholder="Optional 2nd number"
            />
          </label>
        </div>
        <div className="row-2">
          <label className="field">
            <span>Email</span>
            <input
              type="email"
              value={form.email || ""}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="shop@email.com"
            />
          </label>
          <label className="field">
            <span>Invoice Number Prefix</span>
            <input
              value={form.billSettings.invoicePrefix || ""}
              onChange={(e) => updSettings({ invoicePrefix: e.target.value })}
              placeholder="e.g. SCP / 26-27 /"
            />
          </label>
        </div>
        <label className="field">
          <span>Address</span>
          <textarea
            rows={2}
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
          />
        </label>
        <label className="check-row">
          <input
            type="checkbox"
            checked={form.gstEnabled}
            onChange={(e) => setForm({ ...form, gstEnabled: e.target.checked })}
          />
          <span>{t("wizard.gstToggle")}</span>
        </label>
        {form.gstEnabled && (
          <label className="field">
            <span>GSTIN</span>
            <input
              value={form.gstin}
              onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })}
            />
          </label>
        )}

        <hr />

        <label className="field">
          <span>{t("settings.preset")}</span>
          <select
            value={form.billSettings.preset}
            onChange={(e) => updSettings({ preset: e.target.value })}
          >
            <option value="simple_shop">{t("settings.presets.simple_shop")}</option>
            <option value="star_printing">{t("settings.presets.star_printing")}</option>
            <option value="glam_po">{t("settings.presets.glam_po")}</option>
            <option value="detailed_4page_po">{t("settings.presets.detailed_4page_po")}</option>
          </select>
        </label>

        <div className="row-2">
          <label className="field">
            <span>{t("settings.paperSize")}</span>
            <select
              value={form.billSettings.paperSize}
              onChange={(e) => updSettings({ paperSize: e.target.value })}
            >
              <option value="A4">A4</option>
              <option value="A5">A5</option>
            </select>
          </label>
          <label className="field">
            <span>{t("settings.printLang")}</span>
            <select
              value={form.billSettings.printLanguage}
              onChange={(e) => updSettings({ printLanguage: e.target.value })}
            >
              <option value="both">English + हिंदी</option>
              <option value="en">English</option>
              <option value="hi">हिंदी</option>
            </select>
          </label>
        </div>

        <div className="row-2">
          <label className="field">
            <span>Accent Color</span>
            <input
              type="color"
              value={form.billSettings.accentColor}
              onChange={(e) => updSettings({ accentColor: e.target.value })}
            />
          </label>
          <label className="field">
            <span>Highlight / Secondary Color</span>
            <input
              type="color"
              value={form.billSettings.secondaryColor}
              onChange={(e) => updSettings({ secondaryColor: e.target.value })}
            />
          </label>
        </div>

        <div>
          <div className="field-lbl">{t("settings.columns")}</div>
          <div className="row-gap" style={{ flexWrap: "wrap" }}>
            {["hsn", "unit", "discount", "gst"].map((col) => (
              <label key={col} className="check-row-sm">
                <input
                  type="checkbox"
                  checked={Boolean(form.billSettings.columns[col])}
                  onChange={(e) => updCol(col, e.target.checked)}
                />
                <span>{col.toUpperCase()}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="row-2">
          <label className="field">
            <span>{t("settings.upiId")}</span>
            <input
              value={form.billSettings.upiId}
              onChange={(e) => updSettings({ upiId: e.target.value })}
              placeholder="shop@upi"
            />
          </label>
          <label className="field">
            <span>Or Upload Payment QR Image</span>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => uploadImg("qrImageUrl", e.target.files?.[0])}
            />
          </label>
        </div>

        <div className="section-box">
          <b>Bank Details</b>
          <div className="row-2">
            <label className="field">
              <small>Beneficiary Name</small>
              <input
                placeholder="GLAM SUGGA ENTERPRISES"
                value={form.billSettings.bank?.beneficiary || ""}
                onChange={(e) =>
                  updSettings({
                    bank: { ...(form.billSettings.bank || {}), beneficiary: e.target.value },
                  })
                }
              />
            </label>
            <label className="field">
              <small>Bank Name</small>
              <input
                placeholder="ICICI Bank"
                value={form.billSettings.bank?.bankName || ""}
                onChange={(e) =>
                  updSettings({
                    bank: { ...(form.billSettings.bank || {}), bankName: e.target.value },
                  })
                }
              />
            </label>
            <label className="field">
              <small>Account Number</small>
              <input
                placeholder="634905500601"
                value={form.billSettings.bank?.accountNumber || ""}
                onChange={(e) =>
                  updSettings({
                    bank: { ...(form.billSettings.bank || {}), accountNumber: e.target.value },
                  })
                }
              />
            </label>
            <label className="field">
              <small>IFSC Code</small>
              <input
                placeholder="CBIN0281434"
                value={form.billSettings.bank?.ifsc || ""}
                onChange={(e) =>
                  updSettings({
                    bank: { ...(form.billSettings.bank || {}), ifsc: e.target.value.toUpperCase() },
                  })
                }
              />
            </label>
            <label className="field">
              <small>Branch</small>
              <input
                placeholder="Naya Tola, Patna"
                value={form.billSettings.bank?.branch || ""}
                onChange={(e) =>
                  updSettings({
                    bank: { ...(form.billSettings.bank || {}), branch: e.target.value },
                  })
                }
              />
            </label>
          </div>
        </div>

        <div className="row-2">
          <label className="field">
            <span>Logo</span>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => uploadImg("logoUrl", e.target.files?.[0])}
            />
            {form.billSettings.logoUrl && (
              <img
                src={resolveAssetUrl(form.billSettings.logoUrl)}
                alt="Logo"
                style={{ height: 36, objectFit: "contain" }}
              />
            )}
          </label>
          <label className="field">
            <span>Signature</span>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => uploadImg("signatureUrl", e.target.files?.[0])}
            />
          </label>
        </div>

        <label className="field">
          <span>{t("settings.terms")}</span>
          <textarea
            rows={3}
            value={(form.billSettings.terms || []).join("\n")}
            onChange={(e) => updSettings({ terms: e.target.value.split("\n") })}
          />
        </label>

        <hr />

        <div className="section-box">
          <b>Dynamic Table Column Headers</b>
          <div className="row-2">
            {[
              ["sno", "S.No (#)"],
              ["item", "Item"],
              ["hsn", "HSN"],
              ["qty", "Qty"],
              ["unit", "Unit"],
              ["rate", "Rate"],
              ["discount", "Disc %"],
              ["gst", "GST %"],
              ["amount", "Amount"],
            ].map(([k, placeholder]) => (
              <label key={k} className="field">
                <small>{placeholder}</small>
                <input
                  placeholder={placeholder}
                  value={form.billSettings.columnLabels?.[k] || ""}
                  onChange={(e) => updColLabel(k, e.target.value)}
                />
              </label>
            ))}
          </div>
        </div>

        <div className="section-box">
          <b>Dynamic Key-Value Labels</b>
          <div className="row-2">
            {[
              ["billNo", "Bill No"],
              ["date", "Date"],
              ["customer", "Customer"],
              ["mobile", "Mobile"],
              ["address", "Address"],
              ["subtotal", "Subtotal"],
              ["grandTotal", "Grand Total"],
              ["paid", "Paid (Jama)"],
              ["balance", "Balance (Baaki)"],
              ["signatory", "Authorised Signatory"],
            ].map(([k, placeholder]) => (
              <label key={k} className="field">
                <small>{placeholder}</small>
                <input
                  placeholder={placeholder}
                  value={form.billSettings.fieldLabels?.[k] || ""}
                  onChange={(e) => updFieldLabel(k, e.target.value)}
                />
              </label>
            ))}
          </div>
        </div>

        <div className="section-box">
          <div className="row-between">
            <b>Custom Key-Value Fields (e.g. Vehicle No, FSSAI, PO No)</b>
            <button type="button" className="btn-secondary-sm" onClick={addCustomField}>
              + Add Key-Value
            </button>
          </div>
          {(form.billSettings.customFields || []).map((cf, idx) => (
            <div key={idx} className="kv-edit-row">
              <input
                placeholder="Key (e.g. Vehicle No)"
                value={cf.key}
                onChange={(e) => updCustomField(idx, "key", e.target.value)}
              />
              <input
                placeholder="Default Value"
                value={cf.value}
                onChange={(e) => updCustomField(idx, "value", e.target.value)}
              />
              <button
                type="button"
                className="btn-icon-danger"
                onClick={() => removeCustomField(idx)}
              >
                ✕
              </button>
            </div>
          ))}
        </div>

        <div className="section-box">
          <div className="row-between">
            <b>Signatories (Add / Remove per company)</b>
            <button type="button" className="btn-secondary-sm" onClick={addSignatory}>
              + Add Signatory
            </button>
          </div>
          {(form.billSettings.signatories || []).map((sig, idx) => (
            <div key={idx} className="item-card">
              <div className="row-between">
                <small><b>Signatory #{idx + 1}</b></small>
                <button type="button" className="btn-icon-danger" onClick={() => removeSignatory(idx)}>
                  ✕
                </button>
              </div>
              <div className="row-2">
                <input
                  placeholder="Role (e.g. Prepared by)"
                  value={sig.role || ""}
                  onChange={(e) => updSignatory(idx, "role", e.target.value)}
                />
                <input
                  placeholder="Dept (e.g. Purchase)"
                  value={sig.dept || ""}
                  onChange={(e) => updSignatory(idx, "dept", e.target.value)}
                />
              </div>
              <div className="row-2">
                <input
                  placeholder="Person Name"
                  value={sig.name || ""}
                  onChange={(e) => updSignatory(idx, "name", e.target.value)}
                />
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => uploadSigImg(idx, e.target.files?.[0])}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="section-box">
          <div className="row-between">
            <b>Document Pages ({1 + (form.billSettings.extraPages?.length || 0)} Page(s))</b>
            <button type="button" className="btn-secondary-sm" onClick={addExtraPage}>
              + Add Page
            </button>
          </div>
          {(form.billSettings.extraPages || []).map((pg, idx) => (
            <div key={idx} className="item-card">
              <div className="row-between">
                <small><b>Page {idx + 2}</b></small>
                <button type="button" className="btn-icon-danger" onClick={() => removeExtraPage(idx)}>
                  ✕
                </button>
              </div>
              <input
                placeholder="Page Section Title (e.g. Commercial Terms & Scope)"
                value={pg.title || ""}
                onChange={(e) => updExtraPage(idx, "title", e.target.value)}
              />
              <textarea
                rows={4}
                placeholder="Enter page content / clauses (one per line)..."
                value={pg.content || ""}
                onChange={(e) => updExtraPage(idx, "content", e.target.value)}
              />
            </div>
          ))}
        </div>

        <button type="submit" className="btn-primary-lg" disabled={saving}>
          {saving ? t("common.loading") : t("settings.save")}
        </button>
      </form>

      <div className="billing-preview">
        <ScaledPreviewFrame baseWidth={700}>
          <BillPreview
            shop={{ ...shop, ...form }}
            invoice={{
              invoiceNumber: form.billSettings.invoicePrefix
                ? `${form.billSettings.invoicePrefix} 74`
                : "BILL-0001",
              date: new Date(),
              type: form.gstEnabled ? "gst_invoice" : "simple_bill",
              customerSnapshot: {
                name: "Max Health Care Institute Limited",
                address: "Saket New Delhi :- 110017",
                gstin: "10FJNPK6277A1ZC",
                state: "Delhi",
                stateCode: "07",
              },
              paid: toPaise(100),
            }}
            calc={SAMPLE_CALC}
          />
        </ScaledPreviewFrame>
      </div>
      </div>
    </div>
  );
}
