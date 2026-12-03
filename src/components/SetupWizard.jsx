import { useState } from "react";
import { useTranslation } from "react-i18next";
import { api, resolveAssetUrl } from "../api.js";
import BillPreview from "./BillPreview.jsx";
import ScaledPreviewFrame from "./ScaledPreviewFrame.jsx";
import { toPaise } from "../utils/money.js";

const COLORS = ["#0f766e", "#c62828", "#1d4ed8", "#7c3aed", "#b45309", "#15803d"];

const SAMPLE_CALC = {
  items: [
    { name: "A4 Printing Paper", nameHindi: "ए4 पेपर", hsn: "4802", qty: 2, unit: "Ream", rate: 26000, gstPercent: 12, total: 58240 },
    { name: "Spiral Binding", nameHindi: "स्पाइरल बाइंडिंग", hsn: "4901", qty: 5, unit: "Nos", rate: 4000, gstPercent: 18, total: 23600 },
  ],
  subtotal: 72000,
  taxBreakdown: { cgst: 4920, sgst: 4920, igst: 0, totalTax: 9840 },
  total: 81840,
};

export default function SetupWizard({ shop, onComplete }) {
  const { t } = useTranslation();
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    name: shop?.name || "",
    phone: shop?.phone || "",
    address: shop?.address || "",
    state: shop?.state || "Maharashtra",
    gstEnabled: Boolean(shop?.gstEnabled),
    gstin: shop?.gstin || "",
    billSettings: {
      preset: shop?.billSettings?.preset || "simple_shop",
      logoUrl: shop?.billSettings?.logoUrl || "",
      accentColor: shop?.billSettings?.accentColor || "#0f766e",
      fontSize: shop?.billSettings?.fontSize || "md",
      paperSize: shop?.billSettings?.paperSize || "A4",
      printLanguage: shop?.billSettings?.printLanguage || "both",
      upiId: shop?.billSettings?.upiId || "",
      showUpiQr: true,
      columns: { hsn: true, discount: false, gst: true, unit: true },
      terms: shop?.billSettings?.terms || [
        "1. Goods once sold will not be taken back.",
        "2. Subject to local jurisdiction.",
      ],
    },
  });

  const updSettings = (patch) =>
    setForm((prev) => ({
      ...prev,
      billSettings: { ...prev.billSettings, ...patch },
    }));

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const { url } = await api.uploadAsset(file);
      updSettings({ logoUrl: url });
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleFinish = async (skip = false) => {
    setSaving(true);
    setError("");
    try {
      const updated = await api.updateShop({
        name: form.name || "My Shop",
        phone: form.phone,
        address: form.address,
        state: form.state,
        gstEnabled: form.gstEnabled,
        gstin: form.gstin,
        billSettings: form.billSettings,
        onboardingCompleted: true,
      });
      onComplete(updated, skip);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const previewShop = {
    ...shop,
    ...form,
  };

  const previewInvoice = {
    invoiceNumber: "BILL-0001",
    date: new Date(),
    type: form.gstEnabled ? "gst_invoice" : "simple_bill",
    customerSnapshot: { name: "Ramesh Kumar", phone: "9876543210", address: "Main Market" },
    paid: toPaise(500),
  };

  return (
    <div className="wizard-shell">
      <div className="wizard-card">
        <div className="wizard-head">
          <div>
            <h2>{t("wizard.title")}</h2>
            <p className="muted">{t("wizard.subtitle")}</p>
          </div>
          <button type="button" className="btn-ghost-sm" onClick={() => handleFinish(true)}>
            {t("wizard.skip")}
          </button>
        </div>

        <div className="wizard-steps">
          {[1, 2, 3, 4, 5].map((n) => (
            <div key={n} className={`w-step ${step === n ? "active" : step > n ? "done" : ""}`}>
              <span>{n}</span>
              <small>{t(`wizard.step${n}`)}</small>
            </div>
          ))}
        </div>

        {error && <div className="alert-error">{error}</div>}

        {step === 1 && (
          <div className="stack-md">
            <label className="field">
              <span>Shop Name</span>
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Sharma Kirana Store"
              />
            </label>
            <label className="field">
              <span>Mobile Number</span>
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </label>
            <label className="field">
              <span>Shop Address</span>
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
                  placeholder="27ABCDE1234F1Z5"
                />
              </label>
            )}
          </div>
        )}

        {step === 2 && (
          <div className="stack-md">
            <label className="upload-box">
              <span>{uploading ? t("common.loading") : t("wizard.uploadLogo")}</span>
              <input type="file" accept="image/*" onChange={handleLogoUpload} hidden />
            </label>
            {form.billSettings.logoUrl && (
              <div className="logo-preview">
                <img src={resolveAssetUrl(form.billSettings.logoUrl)} alt="Logo" />
              </div>
            )}
          </div>
        )}

        {step === 3 && (
          <div className="stack-md">
            <div>
              <div className="field-lbl">Accent Color</div>
              <div className="color-swatches">
                {COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={`swatch ${form.billSettings.accentColor === c ? "selected" : ""}`}
                    style={{ background: c }}
                    onClick={() => updSettings({ accentColor: c })}
                  />
                ))}
              </div>
            </div>

            <label className="field">
              <span>{t("settings.printLang")}</span>
              <select
                value={form.billSettings.printLanguage}
                onChange={(e) => updSettings({ printLanguage: e.target.value })}
              >
                <option value="both">Both (English + हिंदी)</option>
                <option value="en">English Only</option>
                <option value="hi">हिंदी (Hindi Only)</option>
              </select>
            </label>

            <label className="field">
              <span>{t("settings.upiId")}</span>
              <input
                value={form.billSettings.upiId}
                onChange={(e) => updSettings({ upiId: e.target.value })}
                placeholder="shopname@upi"
              />
            </label>
          </div>
        )}

        {step === 4 && (
          <div className="preset-grid">
            {["simple_shop", "star_printing", "glam_po", "detailed_4page_po"].map((p) => (
              <button
                key={p}
                type="button"
                className={`preset-card ${form.billSettings.preset === p ? "selected" : ""}`}
                onClick={() => updSettings({ preset: p })}
              >
                <div className="preset-title">{t(`settings.presets.${p}`)}</div>
              </button>
            ))}
          </div>
        )}

        {step === 5 && (
          <div className="wizard-preview-box">
            <ScaledPreviewFrame baseWidth={700}>
              <BillPreview shop={previewShop} invoice={previewInvoice} calc={SAMPLE_CALC} />
            </ScaledPreviewFrame>
          </div>
        )}

        <div className="wizard-actions">
          {step > 1 && (
            <button type="button" className="btn-secondary-lg" onClick={() => setStep(step - 1)}>
              {t("wizard.back")}
            </button>
          )}
          {step < 5 ? (
            <button type="button" className="btn-primary-lg" onClick={() => setStep(step + 1)}>
              {t("wizard.next")}
            </button>
          ) : (
            <button
              type="button"
              className="btn-primary-lg"
              disabled={saving}
              onClick={() => handleFinish(false)}
            >
              {saving ? t("common.loading") : t("wizard.finish")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
