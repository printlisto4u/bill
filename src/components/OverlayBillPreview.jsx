import { resolveAssetUrl } from "../api.js";
import { fmtDateIN, formatINR, toWordsEnglish, toWordsHindi } from "../utils/money.js";

/**
 * Mode A: Multi-page Pixel-Exact Overlay Template Renderer.
 * Renders every uploaded PDF/image page as a .pdf-page, masks old customer/product/logo
 * areas in white when maskBg is enabled, and prints live shop & bill data on top.
 */
export default function OverlayBillPreview({ shop, overlayConfig, invoice, calc }) {
  const cfg = overlayConfig || {};
  const paperSize = cfg.paperSize || "A4";
  const printDataOnly = Boolean(cfg.printDataOnly);
  const fields = cfg.fields || [];

  const pages = cfg.pages?.length
    ? cfg.pages
    : [{ pageIndex: 0, backgroundUrl: cfg.backgroundUrl || "" }];

  const items = calc?.items || invoice?.items || [];
  const subtotal = calc?.subtotal ?? invoice?.subtotal ?? 0;
  const tax = calc?.taxBreakdown || invoice?.taxBreakdown || { totalTax: 0 };
  const total = calc?.total ?? invoice?.total ?? 0;
  const cust = invoice?.customerSnapshot || {};
  const printLang = shop?.billSettings?.printLanguage || "both";
  const logoSrc = resolveAssetUrl(shop?.billSettings?.logoUrl);

  const renderFieldValue = (key) => {
    if (key.startsWith("cover_")) return null;
    switch (key) {
      case "shopLogo":
        return logoSrc ? (
          <img
            src={logoSrc}
            alt={shop?.name || "Logo"}
            style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }}
          />
        ) : (
          <b style={{ fontSize: "14px" }}>{shop?.name || ""}</b>
        );
      case "shopName":
        return (
          <div>
            <b>{shop?.name || ""}</b>
            {shop?.address && <div style={{ fontSize: "10px", fontWeight: 400 }}>{shop.address}</div>}
          </div>
        );
      case "invoiceNumber":
        return invoice?.invoiceNumber || "BILL-0001";
      case "date":
        return fmtDateIN(invoice?.date || new Date());
      case "customerName":
        return cust.name || "Walk-in Customer";
      case "customerPhone":
        return cust.phone || "";
      case "subtotal":
        return formatINR(subtotal);
      case "gst":
        return formatINR(tax.totalTax || 0);
      case "total":
        return formatINR(total);
      case "totalInWords":
        return printLang === "hi" ? toWordsHindi(total) : toWordsEnglish(total);
      case "signature":
        return shop?.name ? `For ${shop.name}` : "Authorised Signatory";
      case "itemsTable":
        return (
          <table className="overlay-items-tbl">
            <tbody>
              {items.map((it, idx) => (
                <tr key={idx}>
                  <td style={{ width: "8%" }}>{idx + 1}</td>
                  <td style={{ width: "44%" }}>
                    {it.name} {it.nameHindi ? `/ ${it.nameHindi}` : ""}
                  </td>
                  <td style={{ width: "14%" }}>
                    {it.qty} {it.unit || ""}
                  </td>
                  <td style={{ width: "16%", textAlign: "right" }}>{formatINR(it.rate)}</td>
                  <td style={{ width: "18%", textAlign: "right" }}>{formatINR(it.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        );
      default:
        return "";
    }
  };

  return (
    <div className={`bill-preview-wrap paper-${paperSize.toLowerCase()} stack-md`}>
      {pages.map((pg, idx) => {
        const bgUrl = !printDataOnly && pg.backgroundUrl ? resolveAssetUrl(pg.backgroundUrl) : "";
        const pageFields = fields.filter((f) => (f.pageIndex ?? 0) === idx);
        return (
          <div
            key={idx}
            className={`pdf-page overlay-sheet overlay-${paperSize.toLowerCase()}`}
            style={{
              backgroundImage: bgUrl ? `url("${bgUrl}")` : "none",
              backgroundSize: "100% 100%",
              backgroundRepeat: "no-repeat",
            }}
          >
            {pageFields.map((f) => (
              <div
                key={f.key}
                className="overlay-field-val"
                style={{
                  left: `${f.xPct}%`,
                  top: `${f.yPct}%`,
                  width: `${f.wPct}%`,
                  height: `${f.hPct}%`,
                  fontSize: `${f.fontSize || 12}px`,
                  textAlign: f.align || "left",
                  backgroundColor: !printDataOnly && f.maskBg !== false ? "#ffffff" : "transparent",
                  padding: !printDataOnly && f.maskBg !== false ? "2px 4px" : 0,
                }}
              >
                {renderFieldValue(f.key)}
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}
