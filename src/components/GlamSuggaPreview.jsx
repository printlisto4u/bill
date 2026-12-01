import { Fragment } from "react";
import { inrPlain, num } from "../utils.js";

const MultiLine = ({ text, className }) =>
  String(text || "")
    .split("\n")
    .filter((l) => l.trim() !== "")
    .map((line, i) => (
      <div key={i} className={className}>
        {line}
      </div>
    ));

/**
 * 1-Page Equipment BOQ Purchase Order / Invoice Template
 * Faithfully matches Glam Sugga Enterprises' official letterhead & PO layout,
 * while dynamically adapting to ANY company's branding, colors, logo, terms, and line items.
 */
export default function GlamSuggaPreview({
  buyer,
  consignee,
  poMeta,
  templateConfig = {},
  calc,
}) {
  const cfg = {
    documentTitle: "PURCHASE ORDER",
    tableHeaderBg: "#b7dde8",
    grandTotalBg: "#c5e0b4",
    showLetterheadBar: true,
    showSecondaryBrand: true,
    showFooterStrip: true,
    showStampBox: true,
    currencyCode: "INR",
    totalLabel: poMeta.totalLabel || "Total For Equipments",
    gstLabel: poMeta.gstLabel || `GST @ ${poMeta.gstRate ?? 18}%`,
    grandTotalLabel: poMeta.grandTotalLabel || "GRAND TOTAL FOR EQUIPMENTS",
    billingHeader: "BILLING DETAILS :",
    deliveryHeader: "DELIVERY ADDRESS :",
    termsHeader: "Terms & Conditions",
    ...templateConfig,
  };

  const primaryColor = buyer.theme || "#c62828";
  const tableHeaderBg = cfg.tableHeaderBg || buyer.accent || "#b7dde8";
  const grandTotalBg = cfg.grandTotalBg || "#c5e0b4";

  // Group rows by category preserving order (A. OUT DOOR UNITS, B. INDOOR UNITS, C. ACCESSORIES)
  const groups = [];
  const letters = ["A.", "B.", "C.", "D.", "E.", "F.", "G.", "H."];

  calc.rows.forEach((r) => {
    const rawCat = (r.category || "ITEMS").trim();
    const cleanedCat = rawCat.replace(/^[A-Z]\.\s*/i, "");
    let g = groups.find((x) => x.rawCat === rawCat);
    if (!g) {
      const explicitKey =
        r.categoryKey ||
        (rawCat.match(/^([A-Z]\.)\s*/i)?.[1] || letters[groups.length] || `${groups.length + 1}.`);
      g = {
        rawCat,
        key: explicitKey,
        title: cleanedCat,
        rows: [],
        qtySum: 0,
      };
      groups.push(g);
    }
    g.rows.push(r);
    g.qtySum += num(r.qty);
  });

  const termsList = Array.isArray(poMeta.terms)
    ? poMeta.terms
    : String(poMeta.terms || "")
        .split("\n")
        .filter(Boolean);

  const billingTitle = poMeta.billingTitle || buyer.subtitle || buyer.name;
  const billingAddr = poMeta.billingAddr || buyer.addr;
  const billingGst = poMeta.billingGst || buyer.gstin;
  const billingMob = poMeta.billingMob || buyer.phone;

  return (
    <div
      className="pdf-document glam-doc"
      style={{
        "--glam-primary": primaryColor,
        "--glam-tbl-head": tableHeaderBg,
        "--glam-grand-bg": grandTotalBg,
      }}
    >
      <div className="pdf-page glam-page">
        {/* Letterhead Left Red Vertical Accent Bar */}
        {cfg.showLetterheadBar !== false && <div className="glam-left-bar" />}

        {/* Top Letterhead Header */}
        <div className="glam-header">
          <div className="glam-header-left">
            <div className="glam-logo-row">
              {buyer.logo ? (
                <img src={buyer.logo} alt={buyer.name} className="glam-logo" />
              ) : (
                <div className="glam-logo-fallback" style={{ color: primaryColor }}>
                  {buyer.name}
                </div>
              )}
            </div>
            {(poMeta.topLeftOrg || poMeta.topLeftCity) && (
              <div className="glam-top-org">
                {poMeta.topLeftOrg && <div>{poMeta.topLeftOrg}</div>}
                {poMeta.topLeftCity && <div>{poMeta.topLeftCity}</div>}
              </div>
            )}
          </div>

          <div className="glam-header-right">
            {buyer.subtitle && <div className="glam-gallery-title">{buyer.subtitle}</div>}
            {cfg.showSecondaryBrand !== false && buyer.secondaryBrand && (
              <div className="glam-secondary-brand">
                {buyer.secondaryTagline && (
                  <div className="glam-secondary-tag">{buyer.secondaryTagline}</div>
                )}
                <div className="glam-general-badge">
                  <span className="glam-general-icon">◉</span>
                  <span>{buyer.secondaryBrand}</span>
                </div>
              </div>
            )}
            <div className="glam-doc-meta">
              {poMeta.poNumber && <div className="glam-doc-ref">{poMeta.poNumber}</div>}
              {poMeta.printedAt && <div className="glam-printed-at">{poMeta.printedAt}</div>}
            </div>
          </div>
        </div>

        {/* Centered Document Title */}
        <div className="glam-po-title">{cfg.documentTitle || "PURCHASE ORDER"}</div>

        {/* Recipient & Subject Block */}
        <div className="glam-recipient-block">
          {poMeta.toHeading && <div className="glam-to-line">{poMeta.toHeading}</div>}
          {poMeta.toParty && <div className="glam-to-party">{poMeta.toParty}</div>}
          {poMeta.subject && <div className="glam-subject">{poMeta.subject}</div>}
        </div>

        {/* Main Equipment BOQ Table */}
        <table className="glam-table">
          <thead>
            <tr className="glam-thead-row">
              <th style={{ width: "6%" }} className="c">
                S.No.
              </th>
              <th style={{ width: "52%" }} className="c">
                DESCRIPTION
              </th>
              <th style={{ width: "8%" }} className="c">
                UNIT
              </th>
              <th style={{ width: "7%" }} className="c">
                QTY
              </th>
              <th style={{ width: "13%" }} className="c">
                RATE
              </th>
              <th style={{ width: "14%" }} className="c">
                AMOUNT
              </th>
            </tr>
            <tr className="glam-currency-row">
              <td></td>
              <td></td>
              <td></td>
              <td></td>
              <td className="c bold">{cfg.currencyCode || "INR"}</td>
              <td className="c bold">{cfg.currencyCode || "INR"}</td>
            </tr>
          </thead>
          <tbody>
            {/* Section Roman Heading Row (I. EQUIPMENT - VC5 & J4L SERIES - 78 HP) */}
            {poMeta.equipmentHeading && (
              <tr className="glam-sec-main-row">
                <td className="c bold">{poMeta.sectionRoman || "I"}</td>
                <td className="bold glam-underline">{poMeta.equipmentHeading}</td>
                <td></td>
                <td></td>
                <td></td>
                <td></td>
              </tr>
            )}

            {/* Sub-heading & Intro Paragraph */}
            {(poMeta.equipmentSubHeading || poMeta.equipmentIntro) && (
              <tr className="glam-intro-row">
                <td></td>
                <td>
                  {poMeta.equipmentSubHeading && (
                    <div className="bold">{poMeta.equipmentSubHeading}</div>
                  )}
                  {poMeta.equipmentIntro && (
                    <div className="glam-intro-text">{poMeta.equipmentIntro}</div>
                  )}
                </td>
                <td></td>
                <td></td>
                <td></td>
                <td></td>
              </tr>
            )}

            {/* Category Groups */}
            {groups.map((g) => (
              <Fragment key={g.rawCat}>
                <tr className="glam-cat-row">
                  <td className="c bold">{g.key}</td>
                  <td className="bold">{g.title}</td>
                  <td></td>
                  <td></td>
                  <td></td>
                  <td></td>
                </tr>
                {g.rows.map((r) => (
                  <tr key={r.id} className="glam-item-row">
                    <td></td>
                    <td className={r.italic ? "glam-italic" : ""}>
                      <MultiLine text={r.name} />
                    </td>
                    <td className="c">{r.unit || "Nos"}</td>
                    <td className="c">{r.qty}</td>
                    <td className="r">{inrPlain(r.rate)}</td>
                    <td className="r">{inrPlain(r.gross)}</td>
                  </tr>
                ))}
                {/* Section Qty Subtotal Row */}
                <tr className="glam-qty-sub-row">
                  <td></td>
                  <td></td>
                  <td></td>
                  <td className="c bold glam-qty-total-cell">{g.qtySum}</td>
                  <td></td>
                  <td></td>
                </tr>
              </Fragment>
            ))}

            {/* Totals Block */}
            <tr className="glam-total-line">
              <td></td>
              <td className="bold">{poMeta.totalLabel || cfg.totalLabel}</td>
              <td></td>
              <td></td>
              <td></td>
              <td className="r bold">{inrPlain(calc.partATaxable)}</td>
            </tr>
            <tr className="glam-total-line">
              <td></td>
              <td className="bold">{poMeta.gstLabel || cfg.gstLabel}</td>
              <td></td>
              <td></td>
              <td></td>
              <td className="r bold">{inrPlain(calc.partATax)}</td>
            </tr>
            <tr className="glam-grand-total-row">
              <td></td>
              <td className="c bold">{poMeta.grandTotalLabel || cfg.grandTotalLabel}</td>
              <td></td>
              <td></td>
              <td></td>
              <td className="r bold">{inrPlain(calc.partATotal)}</td>
            </tr>
            {/* Bottom colored accent strip matching the exact printed PO */}
            <tr className="glam-bottom-accent-row">
              <td colSpan="6"></td>
            </tr>
          </tbody>
        </table>

        {/* Terms & Conditions */}
        {termsList.length > 0 && (
          <div className="glam-terms-block">
            <div className="glam-terms-title">{cfg.termsHeader || "Terms & Conditions"}</div>
            {termsList.map((t, idx) => (
              <div
                key={idx}
                className={"glam-term-item" + (idx === 1 ? " glam-term-highlight" : "")}
              >
                {t}
              </div>
            ))}
          </div>
        )}

        {/* Billing Details & Delivery Address 2-Column Box */}
        <div className="glam-address-grid">
          <div className="glam-addr-col">
            <div className="glam-addr-head">{cfg.billingHeader || "BILLING DETAILS :"}</div>
            {billingTitle && <div className="bold">{billingTitle}</div>}
            {billingAddr && <MultiLine text={billingAddr} />}
            {billingGst && (
              <div>
                <b>GST :</b> {billingGst}
              </div>
            )}
            {billingMob && (
              <div>
                <b>MOB NO -</b> {billingMob}
              </div>
            )}
          </div>
          <div className="glam-addr-col glam-addr-col-right">
            <div className="glam-addr-head">{cfg.deliveryHeader || "DELIVERY ADDRESS :"}</div>
            {consignee?.name && <div className="bold">{consignee.name}</div>}
            {consignee?.addr && <MultiLine text={consignee.addr} />}
            {consignee?.contact && <div>{consignee.contact}</div>}
          </div>

          {/* Optional Stamp / Authorised Signatory Overlay on bottom right */}
          {cfg.showStampBox !== false && (
            <div className="glam-stamp-wrap">
              {buyer.stampImg ? (
                <img src={buyer.stampImg} alt="Company Stamp" className="glam-stamp-img" />
              ) : (
                <div className="glam-stamp-seal">
                  <div className="glam-stamp-for">For {buyer.name}</div>
                  <div className="glam-stamp-sig-space"></div>
                  <div className="glam-stamp-auth">Authorised Signatory</div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Letterhead Footer Strip */}
        {cfg.showFooterStrip !== false && (
          <div className="glam-letterhead-footer">
            <div className="glam-footer-contacts">
              {(buyer.altPhones || buyer.phone) && (
                <div className="glam-fc-item">
                  <span className="glam-fc-icon">📞</span>
                  <span>{buyer.altPhones || buyer.phone}</span>
                </div>
              )}
              {(buyer.shopAddr || buyer.addr) && (
                <div className="glam-fc-item">
                  <span className="glam-fc-icon">📍</span>
                  <span>{buyer.shopAddr || buyer.addr}</span>
                </div>
              )}
              {buyer.website && (
                <div className="glam-fc-item">
                  <span className="glam-fc-icon">🌐</span>
                  <span>{buyer.website}</span>
                </div>
              )}
            </div>
            {buyer.tagline && (
              <div className="glam-tagline-bar">
                <span>{buyer.tagline}</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
