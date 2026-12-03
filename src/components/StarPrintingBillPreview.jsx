import { resolveAssetUrl } from "../api.js";
import { toWordsEnglish } from "../utils/money.js";

function fmtDotDate(d) {
  if (!d) return "";
  const dt = new Date(d);
  if (isNaN(dt.getTime())) return String(d);
  const dd = String(dt.getDate()).padStart(2, "0");
  const mm = String(dt.getMonth() + 1).padStart(2, "0");
  const yyyy = dt.getFullYear();
  return `${dd}.${mm}.${yyyy}`;
}

function fmtAmount(paise) {
  const val = Math.trunc(Number(paise) || 0) / 100;
  return val.toFixed(2);
}

function formatStarWords(paise) {
  const base = toWordsEnglish(paise); // "Rupees Twelve Thousand Three Hundred Ninety Only"
  const stripped = base.replace(/^Rupees\s+/i, "").replace(/\s+Only$/i, "");
  return `${stripped} Rupees Only`;
}

function formatStarRate(ratePaise) {
  const p = Math.trunc(Number(ratePaise) || 0);
  if (p > 0 && p < 100) {
    return `${p} PAISA`;
  }
  return (p / 100).toFixed(2);
}

function splitInvoiceNumber(raw, fallbackPrefix = "") {
  const str = String(raw || "").trim();
  if (!str || str === "DRAFT") {
    return { prefix: fallbackPrefix || "SCP / 26-27 / ", num: "DRAFT" };
  }
  const match = str.match(/^(.*?)(\d+)$/);
  if (match) {
    return { prefix: match[1], num: match[2] };
  }
  return { prefix: fallbackPrefix, num: str };
}

function StarBrandWordmark({ shopName, tagline }) {
  const isStar = /star/i.test(shopName || "");
  if (!isStar) {
    return (
      <div className="star-generic-brand">
        <div className="star-generic-name">{shopName || "MY COMPANY"}</div>
        {tagline && <div className="star-generic-tag">{tagline}</div>}
        <div className="star-cmyk-bar">
          <span style={{ background: "#00aeef" }} />
          <span style={{ background: "#ec008c" }} />
          <span style={{ background: "#fff200" }} />
          <span style={{ background: "#1e293b" }} />
        </div>
      </div>
    );
  }

  return (
    <div className="star-logo-lockup">
      <svg
        viewBox="0 0 300 84"
        className="star-svg-mark"
        role="img"
        aria-label="Star Composer and Printers"
      >
        {/* Golden outlined "Star" wordmark + shooting star */}
        <g>
          <text
            x="16"
            y="70"
            fontFamily="Georgia, 'Times New Roman', serif"
            fontWeight="900"
            fontSize="74"
            letterSpacing="0.5"
            fill="#f5c400"
            stroke="#3a2600"
            strokeWidth="2.5"
          >
            Star
          </text>
          {/* Shooting star icon right beside 'r' */}
          <polygon
            points="214,6 226,33 256,33 232,50 241,77 214,60 187,77 196,50 172,33 202,33"
            fill="#f5c400"
            stroke="#3a2600"
            strokeWidth="2.2"
          />
          <polygon
            points="214,17 220,33 236,33 223,43 228,58 214,49 200,58 205,43 192,33 208,33"
            fill="#ffffff"
            opacity="0.38"
          />
          {/* Swoosh tail */}
          <path
            d="M238 44 Q268 30 292 36 Q264 50 238 59 Z"
            fill="#f5c400"
            stroke="#3a2600"
            strokeWidth="2"
          />
        </g>
      </svg>
      <div className="star-sub-red">{tagline || "COMPOSER AND PRINTERS"}</div>
      <div className="star-cmyk-bar">
        <span style={{ background: "#00aeef" }} />
        <span style={{ background: "#ec008c" }} />
        <span style={{ background: "#facc15" }} />
        <span style={{ background: "#111827" }} />
      </div>
    </div>
  );
}

const DOC_HEADING = {
  gst_invoice: "TAX INVOICE",
  simple_bill: "BILL / CASH MEMO",
  quotation: "QUOTATION",
  purchase_order: "PURCHASE ORDER",
  credit_note: "CREDIT NOTE",
};

/**
 * Exact visual replica of STAR COMPOSER AND PRINTERS Tax Invoice
 * (Cyan rounded frames, golden Star lockup, Party GSTIN tab, blue table headers,
 *  bank & signature footer, and paired rounded red total pills).
 */
export default function StarPrintingBillPreview({ shop, invoice, calc }) {
  const settings = shop?.billSettings || {};
  const accent = settings.accentColor || "#008fb3";
  const paperSize = settings.paperSize || "A4";
  const docType = invoice?.type || (shop?.gstEnabled ? "gst_invoice" : "simple_bill");
  const docTitle = DOC_HEADING[docType] || "TAX INVOICE";

  const items = calc?.items || invoice?.items || [];
  const subtotal = calc?.subtotal ?? invoice?.subtotal ?? 0;
  const tax = calc?.taxBreakdown || invoice?.taxBreakdown || { cgst: 0, sgst: 0, igst: 0, totalTax: 0 };
  const rawTotal = calc?.total ?? invoice?.total ?? 0;
  const roundedTotal = Math.round(rawTotal / 100) * 100;
  const roundUpPaise = roundedTotal - rawTotal;
  const grandTotal = rawTotal;

  const cust = invoice?.customerSnapshot || {};
  const logoSrc = resolveAssetUrl(settings.logoUrl);
  const sigSrc = resolveAssetUrl(settings.signatureUrl);
  const stampSrc = resolveAssetUrl(settings.stampUrl);

  // Derive effective GST rate label (e.g. 18% or 9%/9%)
  const firstGstRate = items.find((i) => Number(i.gstPercent) > 0)?.gstPercent || 0;
  const halfRate = firstGstRate ? firstGstRate / 2 : 0;

  const { prefix: invPrefix, num: invNum } = splitInvoiceNumber(
    invoice?.invoiceNumber,
    settings.invoicePrefix || "SCP / 26-27 / "
  );

  const unitCountField = (invoice?.customFields || []).find(
    (f) => /unit/i.test(f?.key || "")
  )?.value;

  const bank = settings.bank || {};
  const stateCode = cust.stateCode || shop?.stateCode || "";
  const addressLines = String(shop?.address || "").split("\n").filter(Boolean);
  const custAddrLines = String(cust.address || "").split("\n").filter(Boolean);

  return (
    <div className={`bill-preview-wrap paper-${paperSize.toLowerCase()} stack-md`}>
      <div
        className="pdf-page star-bill-sheet"
        style={{ "--star-cyan": accent }}
      >
        {/* TOP HEADER ROW: Left Company Card + Right Party Card */}
        <div className="star-top-grid">
          {/* Left Company Card */}
          <div className="star-box star-company-box">
            <div className="star-top-banner">{docTitle}</div>
            <div className="star-gstin-row">
              GSTIN : {shop?.gstin || "—"}
            </div>
            <div className="star-contact-row">
              <div className="star-email">
                {shop?.email && (
                  <>
                    <span className="star-icon-mail">✉</span>
                    <span>{shop.email}</span>
                  </>
                )}
              </div>
              <div className="star-phones">
                {(shop?.phone || settings.secondaryPhone) && (
                  <>
                    <span className="star-icon-phone">☎</span>
                    <div className="star-phone-nums">
                      {shop?.phone && <div>{shop.phone}</div>}
                      {settings.secondaryPhone && <div>{settings.secondaryPhone}</div>}
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className="star-brand-center">
              {logoSrc ? (
                <img src={logoSrc} alt={shop?.name} className="star-uploaded-logo" />
              ) : (
                <StarBrandWordmark shopName={shop?.name} tagline={shop?.tagline} />
              )}
            </div>

            <div className="star-address-block">
              {addressLines.map((line, i) => (
                <div key={i}>{line}</div>
              ))}
            </div>
          </div>

          {/* Right Party Card */}
          <div className="star-box star-party-box">
            <div className="star-party-top">
              <div className="star-to-lbl">To,</div>
              <div className="star-party-center">
                <div className="star-party-name">{cust.name || "Walk-in Customer"}</div>
                {custAddrLines.map((line, i) => (
                  <div key={i} className="star-party-addr">
                    {line}
                  </div>
                ))}
                {cust.phone && <div className="star-party-addr">Mob: {cust.phone}</div>}
              </div>
            </div>
            <div className="star-party-gst-row">
              <div className="star-party-gst-tab">
                <span>Party</span>
                <span>GSTIN :</span>
              </div>
              <div className="star-party-gst-val">{cust.gstin || ""}</div>
            </div>
          </div>
        </div>

        {/* METADATA BAR: Sl. No. | Date | State Code */}
        <div className="star-box star-meta-bar">
          <div className="star-meta-cell">
            <span className="star-meta-lbl">Sl. No. :</span>
            <span className="star-meta-prefix">{invPrefix}</span>
            <span className="star-meta-big">{invNum}</span>
          </div>
          <div className="star-meta-cell star-meta-mid">
            <span className="star-meta-lbl">Date :</span>
            <span className="star-meta-big">{fmtDotDate(invoice?.date || new Date())}</span>
          </div>
          <div className="star-meta-cell star-meta-right">
            <span className="star-meta-lbl">State Code :</span>
            <span className="star-meta-big">{stateCode}</span>
          </div>
        </div>

        {/* MAIN ITEMS TABLE */}
        <div className="star-box star-table-frame">
          <table className="star-items-table">
            <thead>
              <tr>
                <th style={{ width: "6.5%" }}>SL.<br />NO.</th>
                <th style={{ width: "8.5%" }}>HSN<br />CODE</th>
                <th style={{ width: "41%" }}>DESCRIPTION</th>
                <th style={{ width: "7%" }}>UNIT</th>
                <th style={{ width: "10%" }}>QTY.</th>
                <th style={{ width: "13%" }}>RATE (Rs.)</th>
                <th style={{ width: "14%" }}>AMOUNT (Rs.)</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr className="star-empty-row">
                  <td colSpan={7} style={{ textAlign: "center", color: "#64748b", padding: 28 }}>
                    Add items on the left to populate this Tax Invoice
                  </td>
                </tr>
              ) : (
                items.map((it, idx) => {
                  const descLines = String(it.name || "").split("\n").filter(Boolean);
                  const unitLabel = it.unit || "PCS";
                  return (
                    <tr key={idx} className="star-item-row">
                      <td className="c">{idx + 1}.</td>
                      <td className="c">{it.hsn || ""}</td>
                      <td className="star-desc-cell">
                        {descLines.map((l, li) => (
                          <div key={li}>{l}</div>
                        ))}
                        {it.nameHindi && <div className="star-desc-hi">{it.nameHindi}</div>}
                      </td>
                      <td className="c">{unitCountField || "1"}</td>
                      <td className="c">
                        <div>{it.qty}</div>
                        <div>{unitLabel}</div>
                      </td>
                      <td className="c">
                        <div>{formatStarRate(it.rate)}</div>
                        <div>{unitLabel}</div>
                      </td>
                      <td className="r">{fmtAmount(it.taxable ?? it.gross ?? it.total)}</td>
                    </tr>
                  );
                })
              )}
              {/* Spacer row so vertical cyan gridlines extend down cleanly like a printed bill */}
              <tr className="star-spacer-row">
                <td></td>
                <td></td>
                <td></td>
                <td></td>
                <td></td>
                <td></td>
                <td></td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* BOTTOM SECTION: Left (Words + Bank + Signature) | Right (Totals Stack) */}
        <div className="star-bottom-grid">
          <div className="star-bottom-left">
            {/* Amount in Words */}
            <div className="star-box star-words-box">
              <span className="star-rs-lbl">Rs. :</span>
              <span className="star-words-val">{formatStarWords(grandTotal)}</span>
            </div>

            {/* Bank Details & Authorized Signature */}
            <div className="star-box star-bank-sig-box">
              <div className="star-bank-col">
                <div className="star-bank-head">Bank Details:</div>
                <table className="star-bank-tbl">
                  <tbody>
                    {bank.bankName && (
                      <tr>
                        <td>Bank Name</td>
                        <td>: <b>{bank.bankName}</b></td>
                      </tr>
                    )}
                    {(bank.beneficiary || shop?.name) && (
                      <tr>
                        <td>A/C Name</td>
                        <td>: <b>{bank.beneficiary || shop?.name}</b></td>
                      </tr>
                    )}
                    {bank.accountNumber && (
                      <tr>
                        <td>A/C No.</td>
                        <td>: <b>{bank.accountNumber}</b></td>
                      </tr>
                    )}
                    {bank.ifsc && (
                      <tr>
                        <td>IFSC Code</td>
                        <td>: <b>{bank.ifsc}</b></td>
                      </tr>
                    )}
                    {bank.branch && (
                      <tr>
                        <td>Branch</td>
                        <td>: <b>{bank.branch}</b></td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="star-sig-col">
                <div className="star-for-co">For : {shop?.name || "STAR COMPOSER AND PRINTERS"}</div>
                <div className="star-sig-space">
                  {settings.showStamp && stampSrc && (
                    <img src={stampSrc} alt="Stamp" className="star-stamp-img" />
                  )}
                  {settings.showSignature && sigSrc && (
                    <img src={sigSrc} alt="Signature" className="star-sig-img" />
                  )}
                </div>
                <div className="star-auth-lbl">Authorized Signature</div>
              </div>
            </div>
          </div>

          {/* Right Totals Stack (6 paired rounded pill rows) */}
          <div className="star-totals-stack">
            <div className="star-tot-pair">
              <div className="star-tot-lbl">TOTAL</div>
              <div className="star-tot-val">{fmtAmount(subtotal)}</div>
            </div>
            <div className="star-tot-pair">
              <div className="star-tot-lbl">
                <span>CGST</span>
                {tax.cgst > 0 && halfRate > 0 && <span>{halfRate}%</span>}
              </div>
              <div className="star-tot-val">{tax.cgst > 0 ? fmtAmount(tax.cgst) : ""}</div>
            </div>
            <div className="star-tot-pair">
              <div className="star-tot-lbl">
                <span>SGST</span>
                {tax.sgst > 0 && halfRate > 0 && <span>{halfRate}%</span>}
              </div>
              <div className="star-tot-val">{tax.sgst > 0 ? fmtAmount(tax.sgst) : ""}</div>
            </div>
            <div className="star-tot-pair">
              <div className="star-tot-lbl">
                <span>IGST</span>
                {tax.igst > 0 && firstGstRate > 0 && <span>{firstGstRate}%</span>}
              </div>
              <div className="star-tot-val">{tax.igst > 0 ? fmtAmount(tax.igst) : ""}</div>
            </div>
            <div className="star-tot-pair">
              <div className="star-tot-lbl">ROUND UP</div>
              <div className="star-tot-val">
                {roundUpPaise !== 0 ? fmtAmount(roundUpPaise) : ""}
              </div>
            </div>
            <div className="star-tot-pair star-tot-grand">
              <div className="star-tot-lbl">GRAND TOTAL</div>
              <div className="star-tot-val">{fmtAmount(grandTotal)}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
