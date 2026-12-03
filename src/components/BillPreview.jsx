import { QRCodeSVG } from "qrcode.react";
import { resolveAssetUrl } from "../api.js";
import { fmtDateIN, formatINR, toWordsEnglish, toWordsHindi } from "../utils/money.js";
import StarPrintingBillPreview from "./StarPrintingBillPreview.jsx";

const DOC_TITLES = {
  gst_invoice: { en: "TAX INVOICE", hi: "कर चालान (GST इनवॉइस)" },
  simple_bill: { en: "BILL / CASH MEMO", hi: "बिल / कैश मेमो" },
  quotation: { en: "QUOTATION / ESTIMATE", hi: "कोटेशन / अनुमान" },
  purchase_order: { en: "PURCHASE ORDER", hi: "परचेज़ ऑर्डर" },
  credit_note: { en: "CREDIT NOTE", hi: "क्रेडिट नोट" },
};

const FONT_SCALE = { sm: "11px", md: "13px", lg: "15px" };

/**
 * Unified Configurable Bill Engine.
 * Driven by shop.billSettings JSON with presets: simple_shop, glam_po, detailed_4page_po.
 */
export default function BillPreview({ shop, invoice, calc }) {
  const settings = shop?.billSettings || {};
  const preset = settings.preset || "simple_shop";

  if (preset === "star_printing") {
    return <StarPrintingBillPreview shop={shop} invoice={invoice} calc={calc} />;
  }
  const accent = settings.accentColor || "#0f766e";
  const secondary = settings.secondaryColor || "#e0f2fe";
  const paperSize = settings.paperSize || "A4";
  const printLang = settings.printLanguage || "both";
  const cols = {
    hsn: settings.columns?.hsn ?? true,
    discount: settings.columns?.discount ?? false,
    gst: settings.columns?.gst ?? Boolean(shop?.gstEnabled),
    unit: settings.columns?.unit ?? true,
  };

  const docType = invoice?.type || (shop?.gstEnabled ? "gst_invoice" : "simple_bill");
  const titleObj = DOC_TITLES[docType] || DOC_TITLES.simple_bill;
  const docTitle =
    printLang === "hi"
      ? titleObj.hi
      : printLang === "both"
      ? `${titleObj.en} / ${titleObj.hi}`
      : titleObj.en;

  const showGst =
    docType === "gst_invoice" ||
    docType === "credit_note" ||
    (docType !== "simple_bill" && Boolean(shop?.gstEnabled));

  const items = calc?.items || invoice?.items || [];
  const subtotal = calc?.subtotal ?? invoice?.subtotal ?? 0;
  const tax = calc?.taxBreakdown || invoice?.taxBreakdown || { cgst: 0, sgst: 0, igst: 0, totalTax: 0 };
  const total = calc?.total ?? invoice?.total ?? 0;
  const paid = invoice?.paid ?? 0;
  const balance = Math.max(0, total - paid);

  const cust = invoice?.customerSnapshot || {};
  const upiString = settings.upiId
    ? `upi://pay?pa=${encodeURIComponent(settings.upiId)}&pn=${encodeURIComponent(
        settings.upiName || shop?.name || "Shop"
      )}&am=${(balance > 0 ? balance : total) / 100}&cu=INR`
    : "";

  const label = (en, hi) => {
    if (printLang === "hi") return hi;
    if (printLang === "both") return `${en} / ${hi}`;
    return en;
  };

  const colLbl = (key, en, hi) => settings.columnLabels?.[key]?.trim() || label(en, hi);
  const fldLbl = (key, en, hi) => settings.fieldLabels?.[key]?.trim() || label(en, hi);
  const customFields = (
    invoice?.customFields?.length ? invoice.customFields : settings.customFields || []
  ).filter((f) => f && f.key?.trim());

  const logoSrc = resolveAssetUrl(settings.logoUrl);
  const sigSrc = resolveAssetUrl(settings.signatureUrl);
  const stampSrc = resolveAssetUrl(settings.stampUrl);
  const qrImgSrc = resolveAssetUrl(settings.qrImageUrl);
  const signatories = settings.signatories || [];
  const extraPages = (settings.extraPages || []).filter(
    (p) => (p.title || "").trim() || (p.content || "").trim()
  );
  const totalPages = 1 + extraPages.length;

  const renderSignatoriesBlock = () => {
    if (signatories.length > 0) {
      return (
        <div className="bill-signatories-grid">
          {signatories.map((s, idx) => {
            const sImg = resolveAssetUrl(s.signatureUrl);
            return (
              <div key={idx} className="bill-sign-box">
                {sImg && <img src={sImg} alt={s.role} className="bill-sig" />}
                <div className="sign-line">
                  <div>{s.role || "Authorised Signatory"}</div>
                  {s.dept && <div className="muted" style={{ margin: 0, fontSize: 10 }}>{s.dept}</div>}
                  {s.name && <div style={{ fontSize: 10 }}>{s.name}</div>}
                </div>
              </div>
            );
          })}
        </div>
      );
    }
    return (
      <div className="bill-sign-box">
        {settings.showStamp && stampSrc && (
          <img src={stampSrc} alt="Stamp" className="bill-stamp" />
        )}
        {settings.showSignature && sigSrc && (
          <img src={sigSrc} alt="Signature" className="bill-sig" />
        )}
        <div className="sign-line">{fldLbl("signatory", "Authorised Signatory", "हस्ताक्षर")}</div>
      </div>
    );
  };

  return (
    <div className={`bill-preview-wrap paper-${paperSize.toLowerCase()} stack-md`}>
      <div
        className={`pdf-page bill-sheet preset-${preset}`}
        style={{
          "--bill-accent": accent,
          "--bill-secondary": secondary,
          fontSize: FONT_SCALE[settings.fontSize || "md"],
        }}
      >
        {/* Glam preset left vertical accent bar */}
        {preset === "glam_po" && <div className="preset-glam-bar" style={{ background: accent }} />}

        {/* Detailed corporate top bar */}
        {preset === "detailed_4page_po" && (
          <div className="preset-corp-divider">
            <div style={{ background: accent, height: 4, flex: 2 }} />
            <div style={{ background: "#f59e0b", height: 4, flex: 1 }} />
          </div>
        )}

        {/* Header */}
        <div className="bill-header" style={{ borderBottomColor: accent }}>
          <div className="bill-shop-brand">
            {logoSrc && <img src={logoSrc} alt={shop?.name} className="bill-logo" />}
            <div>
              <div className="bill-shop-name" style={{ color: accent }}>
                {shop?.name || "My Shop"}
              </div>
              {shop?.tagline && <div className="bill-shop-tag">{shop.tagline}</div>}
              {shop?.address && <div className="bill-shop-meta">{shop.address}</div>}
              <div className="bill-shop-meta">
                {shop?.phone && <span>📞 {shop.phone} </span>}
                {shop?.gstEnabled && shop?.gstin && <span>| GSTIN: <b>{shop.gstin}</b></span>}
              </div>
            </div>
          </div>

          <div className="bill-doc-meta">
            <div className="bill-doc-title" style={{ background: accent, color: "#fff" }}>
              {docTitle}
            </div>
            <div>
              <b>{fldLbl("billNo", "Bill No", "बिल नं.")}:</b> {invoice?.invoiceNumber || "DRAFT"}
            </div>
            <div>
              <b>{fldLbl("date", "Date", "दिनांक")}:</b> {fmtDateIN(invoice?.date || new Date())}
            </div>
            {invoice?.dueDate && (
              <div>
                <b>{fldLbl("dueDate", "Due Date", "देय तिथि")}:</b> {fmtDateIN(invoice.dueDate)}
              </div>
            )}
            {totalPages > 1 && (
              <div className="muted" style={{ margin: 0, fontSize: 10 }}>
                Page 1 of {totalPages}
              </div>
            )}
          </div>
        </div>

        {settings.headerText && <div className="bill-custom-note">{settings.headerText}</div>}

        {/* Customer Box & Dynamic Key-Value Fields */}
        <div className="bill-customer-box" style={{ background: secondary }}>
          <div>
            <b>{fldLbl("customer", "Customer", "ग्राहक")}:</b> {cust.name || "Walk-in Customer"}
          </div>
          {cust.phone && (
            <div>
              <b>{fldLbl("mobile", "Mobile", "मोबाइल")}:</b> {cust.phone}
            </div>
          )}
          {cust.address && (
            <div>
              <b>{fldLbl("address", "Address", "पता")}:</b> {cust.address}
            </div>
          )}
          {cust.gstin && (
            <div>
              <b>GSTIN:</b> {cust.gstin}
            </div>
          )}
          {customFields.map((cf, idx) => (
            <div key={idx}>
              <b>{cf.key}:</b> {cf.value}
            </div>
          ))}
        </div>

        {/* Items Table */}
        <table className="bill-table">
          <thead>
            <tr style={{ background: accent, color: "#fff" }}>
              <th>{colLbl("sno", "#", "#")}</th>
              <th>{colLbl("item", "Item", "सामान")}</th>
              {cols.hsn && <th>{colLbl("hsn", "HSN", "HSN")}</th>}
              <th>{colLbl("qty", "Qty", "मात्रा")}</th>
              {cols.unit && <th>{colLbl("unit", "Unit", "इकाई")}</th>}
              <th>{colLbl("rate", "Rate", "दर")}</th>
              {cols.discount && <th>{colLbl("discount", "Disc%", "छूट%")}</th>}
              {showGst && cols.gst && <th>{colLbl("gst", "GST%", "GST%")}</th>}
              <th className="num">{colLbl("amount", "Amount", "राशि")}</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan={9} style={{ textAlign: "center", padding: 16, color: "#64748b" }}>
                  {label("No items added yet", "अभी कोई सामान नहीं जोड़ा गया")}
                </td>
              </tr>
            ) : (
              items.map((it, idx) => (
                <tr key={idx}>
                  <td>{idx + 1}</td>
                  <td>
                    <div>{it.name}</div>
                    {it.nameHindi && printLang !== "en" && (
                      <div className="bill-item-hi">{it.nameHindi}</div>
                    )}
                  </td>
                  {cols.hsn && <td>{it.hsn || "-"}</td>}
                  <td>{it.qty}</td>
                  {cols.unit && <td>{it.unit || "Nos"}</td>}
                  <td>{formatINR(it.rate)}</td>
                  {cols.discount && <td>{it.discPercent || 0}%</td>}
                  {showGst && cols.gst && <td>{it.gstPercent || 0}%</td>}
                  <td className="num">{formatINR(it.total)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {/* Totals & Words */}
        <div className="bill-summary-grid">
          <div className="bill-words-box">
            <div className="bill-words-lbl">{fldLbl("amountInWords", "Amount in Words", "शब्दों में राशि")}:</div>
            {printLang !== "hi" && <div>{toWordsEnglish(total)}</div>}
            {printLang !== "en" && <div>{toWordsHindi(total)}</div>}
            {invoice?.notes && (
              <div className="bill-notes">
                <b>{label("Notes", "नोट")}:</b> {invoice.notes}
              </div>
            )}
          </div>

          <div className="bill-totals-box">
            <div className="tot-row">
              <span>{fldLbl("subtotal", "Subtotal", "उप-योग")}</span>
              <span>{formatINR(subtotal)}</span>
            </div>
            {showGst && tax.cgst > 0 && (
              <>
                <div className="tot-row">
                  <span>CGST</span>
                  <span>{formatINR(tax.cgst)}</span>
                </div>
                <div className="tot-row">
                  <span>SGST</span>
                  <span>{formatINR(tax.sgst)}</span>
                </div>
              </>
            )}
            {showGst && tax.igst > 0 && (
              <div className="tot-row">
                <span>IGST</span>
                <span>{formatINR(tax.igst)}</span>
              </div>
            )}
            <div className="tot-row grand" style={{ background: secondary, borderColor: accent }}>
              <span>{fldLbl("grandTotal", "Grand Total", "कुल राशि")}</span>
              <span>{formatINR(total)}</span>
            </div>
            {paid > 0 && (
              <div className="tot-row">
                <span>{fldLbl("paid", "Paid (Jama)", "जमा")}</span>
                <span>{formatINR(paid)}</span>
              </div>
            )}
            {balance > 0 && (
              <div className="tot-row bal">
                <span>{fldLbl("balance", "Balance (Baaki)", "बाकी")}</span>
                <span>{formatINR(balance)}</span>
              </div>
            )}
          </div>
        </div>

        {/* Footer: Bank + UPI QR + Terms + Signatory */}
        <div className="bill-footer-grid">
          <div className="bill-terms">
            {settings.terms?.length > 0 && (
              <>
                <div className="bill-sec-title">{fldLbl("terms", "Terms & Conditions", "नियम व शर्तें")}</div>
                {settings.terms.map((line, i) => (
                  <div key={i}>{line}</div>
                ))}
              </>
            )}
            {settings.showBankDetails && settings.bank?.accountNumber && (
              <div className="bill-bank">
                <b>{label("Bank", "बैंक")}:</b> {settings.bank.bankName} | A/C:{" "}
                {settings.bank.accountNumber} | IFSC: {settings.bank.ifsc}
              </div>
            )}
          </div>

          {settings.showUpiQr && (qrImgSrc || upiString) && (
            <div className="bill-qr-box">
              {qrImgSrc ? (
                <img src={qrImgSrc} alt="Payment QR" style={{ width: 72, height: 72, objectFit: "contain" }} />
              ) : (
                <QRCodeSVG value={upiString} size={72} />
              )}
              <div className="qr-lbl">Scan &amp; Pay (UPI)</div>
            </div>
          )}

          {extraPages.length === 0 && renderSignatoriesBlock()}
        </div>

        {settings.footerText && <div className="bill-thankyou">{settings.footerText}</div>}
      </div>

      {extraPages.map((pg, idx) => (
        <div
          key={idx}
          className={`pdf-page bill-sheet preset-${preset}`}
          style={{
            "--bill-accent": accent,
            "--bill-secondary": secondary,
            fontSize: FONT_SCALE[settings.fontSize || "md"],
          }}
        >
          {preset === "glam_po" && <div className="preset-glam-bar" style={{ background: accent }} />}
          {preset === "detailed_4page_po" && (
            <div className="preset-corp-divider">
              <div style={{ background: accent, height: 4, flex: 2 }} />
              <div style={{ background: "#f59e0b", height: 4, flex: 1 }} />
            </div>
          )}

          <div className="bill-header" style={{ borderBottomColor: accent }}>
            <div className="bill-shop-brand">
              {logoSrc && <img src={logoSrc} alt={shop?.name} className="bill-logo" />}
              <div>
                <div className="bill-shop-name" style={{ color: accent }}>
                  {shop?.name || "My Shop"}
                </div>
                {shop?.gstEnabled && shop?.gstin && (
                  <div className="bill-shop-meta">GSTIN: {shop.gstin}</div>
                )}
              </div>
            </div>
            <div className="bill-doc-meta">
              <div>
                <b>{fldLbl("billNo", "Bill No", "बिल नं.")}:</b> {invoice?.invoiceNumber || "DRAFT"}
              </div>
              <div>
                <b>{fldLbl("date", "Date", "दिनांक")}:</b> {fmtDateIN(invoice?.date || new Date())}
              </div>
              <div className="muted" style={{ margin: 0, fontSize: 10 }}>
                Page {idx + 2} of {totalPages}
              </div>
            </div>
          </div>

          {pg.title && (
            <div className="extra-page-title" style={{ background: accent, color: "#fff" }}>
              {pg.title}
            </div>
          )}

          <div className="extra-page-body">
            {String(pg.content || "")
              .split("\n")
              .map((line, lIdx) => (
                <div key={lIdx} style={{ minHeight: "1.2em" }}>
                  {line}
                </div>
              ))}
          </div>

          {idx === extraPages.length - 1 && (
            <div style={{ marginTop: 24 }}>{renderSignatoriesBlock()}</div>
          )}

          {settings.footerText && <div className="bill-thankyou">{settings.footerText}</div>}
        </div>
      ))}
    </div>
  );
}
