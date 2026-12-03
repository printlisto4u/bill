import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Camera, Upload, Sparkles, Copy, Trash2, Check, RefreshCw } from "lucide-react";
import { api, resolveAssetUrl } from "../api.js";
import BillPreview from "./BillPreview.jsx";
import OverlayBillPreview from "./OverlayBillPreview.jsx";
import OverlayMapper from "./OverlayMapper.jsx";
import { toPaise } from "../utils/money.js";
import { pdfAllPagesToPngFiles } from "../utils/pdfToImage.js";

const SAMPLE_INVOICE = {
  invoiceNumber: "INV-0042",
  date: new Date(),
  type: "gst_invoice",
  customerSnapshot: {
    name: "Ramesh Verma / रमेश वर्मा",
    phone: "9876543210",
    address: "Station Road, Market",
  },
  paid: toPaise(500),
};

const SAMPLE_CALC = {
  items: [
    { name: "A4 Paper Ream", nameHindi: "ए4 पेपर", hsn: "4802", qty: 2, unit: "Ream", rate: 26000, gstPercent: 12, total: 58240 },
    { name: "Gel Pen Box", nameHindi: "जेल पेन बॉक्स", hsn: "9608", qty: 3, unit: "Box", rate: 12000, gstPercent: 18, total: 42480 },
  ],
  subtotal: 88000,
  taxBreakdown: { cgst: 6360, sgst: 6360, igst: 0, totalTax: 12720 },
  total: 100720,
};

export default function CopyBillTab({ shop, userRole, templates, onTemplatesChanged, onShopUpdated }) {
  const { t } = useTranslation();
  const [stage, setStage] = useState("upload"); // upload | processing | review
  const [uploadId, setUploadId] = useState("");
  const [signedOrigUrl, setSignedOrigUrl] = useState("");
  const [mode, setMode] = useState("smart_rebuild"); // smart_rebuild | overlay
  const [billSettings, setBillSettings] = useState(shop?.billSettings || {});
  const [overlayConfig, setOverlayConfig] = useState(null);
  const [templateName, setTemplateName] = useState("My Copied Bill");
  const [mobilePane, setMobilePane] = useState("new"); // orig | new
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [saving, setSaving] = useState(false);

  const cameraRef = useRef(null);
  const fileRef = useRef(null);

  // Poll analysis status while processing
  useEffect(() => {
    if (stage !== "processing" || !uploadId) return;
    let active = true;
    const timer = setInterval(async () => {
      try {
        const res = await api.getTemplateUploadStatus(uploadId);
        if (!active) return;
        if (res.status === "ready" || res.status === "fallback_overlay") {
          setMode(res.mode);
          if (res.recommendedSettings) setBillSettings(res.recommendedSettings);
          if (res.overlayConfig) setOverlayConfig(res.overlayConfig);
          if (res.signedImageUrl) setSignedOrigUrl(res.signedImageUrl);
          if (res.status === "fallback_overlay") {
            setMsg("Switched to Mode A (Exact Overlay) automatically.");
          }
          setStage("review");
        } else if (res.status === "failed") {
          setErr(res.error || "Analysis failed");
          setStage("upload");
        }
      } catch (e) {
        if (active) {
          setErr(e.message);
          setStage("upload");
        }
      }
    }, 1200);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [stage, uploadId]);

  const handleFileSelected = async (e) => {
    const rawFile = e.target.files?.[0];
    if (!rawFile) return;
    setErr("");
    setMsg("");
    setStage("processing");
    try {
      const isPdf =
        rawFile.type === "application/pdf" || /\.pdf$/i.test(rawFile.name || "");
      const uploadableFiles = isPdf ? await pdfAllPagesToPngFiles(rawFile) : [rawFile];

      const up = await api.uploadTemplateFiles(uploadableFiles);
      setUploadId(up.uploadId);
      setSignedOrigUrl(up.signedImageUrl);
      await api.analyzeTemplateUpload(up.uploadId, up.recommendedMode || "smart_rebuild");
    } catch (e2) {
      setErr(e2.message);
      setStage("upload");
    } finally {
      e.target.value = "";
    }
  };

  const handleSwitchMode = async () => {
    const nextMode = mode === "smart_rebuild" ? "overlay" : "smart_rebuild";
    setMode(nextMode);
    if (nextMode === "overlay" && !overlayConfig && uploadId) {
      setStage("processing");
      await api.analyzeTemplateUpload(uploadId, "overlay");
    }
  };

  const handleLogoReplace = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { url } = await api.uploadAsset(file);
      const nextSettings = { ...(shop?.billSettings || {}), logoUrl: url };
      const updated = await api.updateShop({ billSettings: nextSettings });
      onShopUpdated(updated);
      setBillSettings(nextSettings);
      setMsg("Logo updated on template!");
    } catch (err2) {
      setErr(err2.message);
    } finally {
      e.target.value = "";
    }
  };

  const handleSaveTemplate = async () => {
    setSaving(true);
    setErr("");
    try {
      const saved = await api.createTemplate({
        uploadId: uploadId || null,
        name: templateName.trim() || "My Copied Bill",
        mode,
        settings: mode === "smart_rebuild" ? billSettings : null,
        overlayConfig: mode === "overlay" ? overlayConfig : undefined,
        previewImageUrl: signedOrigUrl,
        isDefault: true,
      });
      await api.setDefaultTemplate(saved._id);
      if (mode === "smart_rebuild") {
        onShopUpdated({ ...shop, billSettings });
      }
      await onTemplatesChanged();
      setMsg(`Saved "${saved.name}" as your default bill template!`);
      setStage("upload");
    } catch (e) {
      setErr(e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSetDefault = async (id) => {
    try {
      await api.setDefaultTemplate(id);
      await onTemplatesChanged();
      const updatedShop = await api.getShop();
      onShopUpdated(updatedShop);
    } catch (e) {
      setErr(e.message);
    }
  };

  const handleDuplicate = async (id) => {
    try {
      await api.duplicateTemplate(id);
      await onTemplatesChanged();
    } catch (e) {
      setErr(e.message);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Delete this template?")) return;
    try {
      await api.deleteTemplate(id);
      await onTemplatesChanged();
    } catch (e) {
      setErr(e.message);
    }
  };

  const handleDeleteOriginal = async (upId) => {
    if (!upId || !confirm("Permanently delete the original uploaded photo for privacy?")) return;
    try {
      await api.deleteOriginalUpload(upId);
      setMsg("Original uploaded image deleted.");
    } catch (e) {
      setErr(e.message);
    }
  };

  if (userRole !== "owner") {
    return <div className="card alert-warn">{t("settings.ownerOnly")}</div>;
  }

  return (
    <div className="stack-lg">
      {err && <div className="alert-error">{err}</div>}
      {msg && <div className="alert-info">{msg}</div>}

      {stage === "upload" && (
        <div className="card stack-md">
          <h3>
            <Sparkles size={18} /> {t("copyBill.uploadHeading")}
          </h3>
          <p className="muted">{t("copyBill.uploadHint")}</p>

          <div className="row-gap" style={{ flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn-primary-lg"
              onClick={() => cameraRef.current?.click()}
            >
              <Camera size={18} /> {t("copyBill.cameraBtn")}
            </button>
            <button
              type="button"
              className="btn-secondary-lg"
              onClick={() => fileRef.current?.click()}
            >
              <Upload size={18} /> {t("copyBill.fileBtn")}
            </button>

            <input
              ref={cameraRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileSelected}
              hidden
            />
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              onChange={handleFileSelected}
              hidden
            />
          </div>
        </div>
      )}

      {stage === "processing" && (
        <div className="card" style={{ textAlign: "center", padding: 36 }}>
          <div className="spinner-txt">⏳ {t("copyBill.processing")}</div>
        </div>
      )}

      {stage === "review" && (
        <div className="card stack-md">
          <div className="row-between" style={{ flexWrap: "wrap" }}>
            <div>
              <h3>{mode === "overlay" ? t("copyBill.modeA") : t("copyBill.modeB")}</h3>
            </div>
            <div className="row-gap">
              <button type="button" className="btn-secondary-sm" onClick={handleSwitchMode}>
                <RefreshCw size={15} /> {t("copyBill.tryOther")}
              </button>
              <button
                type="button"
                className="btn-primary-lg"
                disabled={saving}
                onClick={handleSaveTemplate}
              >
                <Check size={18} /> {t("copyBill.looksGood")}
              </button>
            </div>
          </div>

          <div className="row-2">
            <label className="field">
              <span>{t("copyBill.templateName")}</span>
              <input value={templateName} onChange={(e) => setTemplateName(e.target.value)} />
            </label>
            {mode === "smart_rebuild" ? (
              <div className="stack-md">
                <div className="row-2">
                  <label className="field">
                    <span>{t("settings.preset")}</span>
                    <select
                      value={billSettings.preset || "simple_shop"}
                      onChange={(e) =>
                        setBillSettings({ ...billSettings, preset: e.target.value })
                      }
                    >
                      <option value="simple_shop">{t("settings.presets.simple_shop")}</option>
                      <option value="glam_po">{t("settings.presets.glam_po")}</option>
                      <option value="detailed_4page_po">{t("settings.presets.detailed_4page_po")}</option>
                    </select>
                  </label>
                  <label className="field">
                    <span>Accent Color</span>
                    <input
                      type="color"
                      value={billSettings.accentColor || "#0f766e"}
                      onChange={(e) =>
                        setBillSettings({ ...billSettings, accentColor: e.target.value })
                      }
                    />
                  </label>
                </div>
                <div className="row-between" style={{ flexWrap: "wrap" }}>
                  <div className="row-gap" style={{ flexWrap: "wrap" }}>
                    {["hsn", "unit", "discount", "gst"].map((col) => (
                      <label key={col} className="check-row-sm">
                        <input
                          type="checkbox"
                          checked={Boolean(billSettings.columns?.[col])}
                          onChange={(e) =>
                            setBillSettings({
                              ...billSettings,
                              columns: {
                                ...(billSettings.columns || {}),
                                [col]: e.target.checked,
                              },
                            })
                          }
                        />
                        <span>{col.toUpperCase()}</span>
                      </label>
                    ))}
                  </div>
                  <label className="btn-ghost-sm" style={{ cursor: "pointer" }}>
                    <span>Update Shop Logo</span>
                    <input type="file" accept="image/*" onChange={handleLogoReplace} hidden />
                  </label>
                </div>
              </div>
            ) : (
              <div className="stack-md">
                <label className="check-row">
                  <input
                    type="checkbox"
                    checked={Boolean(overlayConfig?.printDataOnly)}
                    onChange={(e) =>
                      setOverlayConfig({ ...overlayConfig, printDataOnly: e.target.checked })
                    }
                  />
                  <span>{t("copyBill.printDataOnly")}</span>
                </label>
                <label className="field">
                  <span>Update / Replace Logo (replaces old logo on bill)</span>
                  <input type="file" accept="image/*" onChange={handleLogoReplace} />
                </label>
              </div>
            )}
          </div>

          {/* Mobile switcher */}
          <div className="subtab-bar mobile-only-tabs">
            <button
              type="button"
              className={`subtab-btn ${mobilePane === "orig" ? "active" : ""}`}
              onClick={() => setMobilePane("orig")}
            >
              {t("copyBill.originalTab")}
            </button>
            <button
              type="button"
              className={`subtab-btn ${mobilePane === "new" ? "active" : ""}`}
              onClick={() => setMobilePane("new")}
            >
              {t("copyBill.newTab")}
            </button>
          </div>

          <div className="copy-review-grid">
            <div className={`review-pane ${mobilePane === "orig" ? "show" : ""}`}>
              <h4>{t("copyBill.originalTab")}</h4>
              {mode !== "overlay" && signedOrigUrl && (
                <img
                  src={resolveAssetUrl(signedOrigUrl)}
                  alt="Original Bill"
                  className="orig-bill-img"
                />
              )}
              {mode === "overlay" && overlayConfig && (
                <OverlayMapper overlayConfig={overlayConfig} onChange={setOverlayConfig} />
              )}
            </div>

            <div className={`review-pane ${mobilePane === "new" ? "show" : ""}`}>
              <h4>{t("copyBill.newTab")} (Sample Data)</h4>
              {mode === "overlay" ? (
                <OverlayBillPreview
                  shop={shop}
                  overlayConfig={overlayConfig}
                  invoice={SAMPLE_INVOICE}
                  calc={SAMPLE_CALC}
                />
              ) : (
                <BillPreview
                  shop={{ ...shop, billSettings }}
                  invoice={SAMPLE_INVOICE}
                  calc={SAMPLE_CALC}
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Saved Templates List */}
      <div className="card stack-md">
        <h3>
          {t("copyBill.savedTemplates")} ({templates.length})
        </h3>
        {templates.length === 0 ? (
          <div className="empty-state">No copied templates yet. Upload an old bill above!</div>
        ) : (
          <div className="list-cards">
            {templates.map((tpl) => (
              <div key={tpl._id} className="bill-list-row">
                <div>
                  <div className="row-gap">
                    <b>{tpl.name}</b>
                    {tpl.isDefault && (
                      <span className="badge badge-paid">{t("copyBill.defaultBadge")}</span>
                    )}
                    <span className="badge badge-pending">
                      {tpl.mode === "overlay" ? "Overlay" : "Smart"} • v{tpl.version}
                    </span>
                  </div>
                  <div className="muted">
                    History versions: {tpl.history?.length || 0}
                  </div>
                </div>
                <div className="row-gap" style={{ flexWrap: "wrap" }}>
                  {!tpl.isDefault && (
                    <button
                      type="button"
                      className="btn-primary-sm"
                      onClick={() => handleSetDefault(tpl._id)}
                    >
                      {t("copyBill.setDefault")}
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn-ghost-sm"
                    onClick={() => handleDuplicate(tpl._id)}
                  >
                    <Copy size={14} /> {t("copyBill.duplicate")}
                  </button>
                  {tpl.uploadId && (
                    <button
                      type="button"
                      className="btn-ghost-sm"
                      onClick={() => handleDeleteOriginal(tpl.uploadId)}
                    >
                      Delete Photo
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn-icon-danger"
                    onClick={() => handleDelete(tpl._id)}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
