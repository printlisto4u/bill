import { resolveAssetUrl } from "../api.js";
import { fmtDateIN, formatINR, toWordsEnglish, toWordsHindi } from "../utils/money.js";

/**
 * Mode A: Pixel-exact Overlay Template Renderer.
 * Places live invoice fields at percentage coordinates over the uploaded bill image
 * (or blank white page when printDataOnly is enabled for pre-printed stationery).
 */
export default function OverlayBillPreview({ shop, overlayConfig, invoice, calc }) {
  const cfg = overlayConfig || {};
  const paperSize = cfg.paperSize || "A4";
  const printDataOnly = Boolean(cfg.printDataOnly);
  const bgUrl = !printDataOnly && cfg.backgroundUrl ? resolveAssetUrl(cfg.backgroundUrl) : "";
  const fields = cfg.fields || [];

  const items = calc?.items || invoice?.items || [];
  const subtotal = calc?.subtotal ?? invoice?.subtotal ?? 0;
  const tax = calc?.taxBreakdown || invoice?.taxBreakdown || { totalTax: 0 };
  const total = calc?.total ?? invoice?.total ?? 0;
  const cust = invoice?.customerSnapshot || {};
  const printLang = shop?.billSettings?.printLanguage || "both";

  const renderFieldValue = (key) => {
    switch (key) {
      case "shopName":
        return shop?.name || "";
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
                  <td style={{ width: "14%" }}>{it.qty}</td>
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
    <div className={`bill-preview-wrap paper-${paperSize.toLowerCase()}`}>
      <div
        className={`pdf-page overlay-sheet overlay-${paperSize.toLowerCase()}`}
        style={{
          backgroundImage: bgUrl ? `url("${bgUrl}")` : "none",
          backgroundSize: "100% 100%",
          backgroundRepeat: "no-repeat",
        }}
      >
        {fields.map((f) => (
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
            }}
          >
            {renderFieldValue(f.key)}
          </div>
        ))}
      </div>
    </div>
  );
}
