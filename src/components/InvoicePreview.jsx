import { fmtDate, inrPlain, toWords } from "../utils.js";
import {
  COMMERCIAL_TERMS,
  SCOPE_MATRIX,
  DISPATCH_DOCS,
  GENERAL_TERMS,
  SEED_SIGNATORIES,
} from "../data.js";

const Lines = ({ text }) =>
  (text || "").split("\n").filter(Boolean).map((l, i) => <div key={i}>{l}</div>);

const shortPartyName = (name, fallback) => {
  const s = String(name || fallback || "").trim();
  const words = s.split(/\s+/);
  return words.slice(0, 2).join(" ") || fallback;
};

export default function InvoicePreview({
  buyer,
  vendor,
  consignee,
  poMeta,
  signatories = SEED_SIGNATORIES,
  calc: c,
}) {
  const commercialTerms = COMMERCIAL_TERMS.map((t) =>
    t.term === "3.8 Contact for this PO"
      ? {
          ...t,
          desc: `Commercial: ${buyer.name || "Buyer"}, ${buyer.phone || ""} | Site: ${consignee.contact || ""}`,
        }
      : t
  );

  const dispatchDocs = DISPATCH_DOCS.map((d, i) =>
    i === 0
      ? `Tax invoice quoting this PO number, HSN/SAC code and GST rate, in the name of ${buyer.name || "Buyer"}, GSTIN ${buyer.gstin || ""}`
      : d
  );
  // Group rows for BOQ table
  const groups = [];
  c.rows.forEach((r) => {
    const cat = r.category || "Items";
    let g = groups.find((x) => x.name === cat);
    if (!g) {
      g = { name: cat, rows: [] };
      groups.push(g);
    }
    g.rows.push(r);
  });

  const renderHeader = (pageNo) => (
    <div className="pdf-header">
      <div className="pdf-header-left">
        {buyer.logo ? (
          <img src={buyer.logo} alt={buyer.name} className="pdf-logo" />
        ) : (
          <div className="pdf-logo-text">{buyer.name}</div>
        )}
      </div>
      <div className="pdf-header-right">
        <div><b>PO No.:</b> {poMeta.poNumber}</div>
        <div><b>Date:</b> {fmtDate(poMeta.poDate)}</div>
        <div className="page-num">Page {pageNo} of 4</div>
      </div>
    </div>
  );

  const renderTopDivider = () => (
    <div className="pdf-divider">
      <div className="divider-green"></div>
      <div className="divider-orange"></div>
    </div>
  );

  const renderFooter = () => (
    <div className="pdf-footer">
      <div className="pdf-divider">
        <div className="divider-green"></div>
        <div className="divider-orange"></div>
      </div>
      <div className="footer-content">
        <div className="footer-item">
          <span className="footer-icon">📍</span>
          <span>{buyer.addr}</span>
        </div>
        <div className="footer-item">
          <span className="footer-icon">📞</span>
          <span>Contact: {buyer.phone}</span>
        </div>
        <div className="footer-item">
          <span className="footer-icon">📄</span>
          <span>GSTIN: <b>{buyer.gstin}</b></span>
        </div>
      </div>
    </div>
  );

  let serialCounter = 0;

  return (
    <div className="pdf-document" style={{ "--primary": buyer.theme || "#006837", "--accent": buyer.accent || "#f37021" }}>
      {/* ==================== PAGE 1 ==================== */}
      <div className="pdf-page">
        {renderHeader(1)}
        {renderTopDivider()}

        <div className="po-title-block">
          <h1 className="po-title">PURCHASE ORDER</h1>
          <div className="po-subtitle">
            Capital Goods – Supply, Installation, Testing &amp; Commissioning of VRF Air-Conditioning System
          </div>
        </div>

        {/* PO Meta Table */}
        <table className="meta-grid-table">
          <tbody>
            <tr>
              <td className="meta-lbl">PO Number</td>
              <td className="meta-val">{poMeta.poNumber}</td>
              <td className="meta-lbl">PO Date</td>
              <td className="meta-val">{fmtDate(poMeta.poDate)}</td>
            </tr>
            <tr>
              <td className="meta-lbl">PO Type</td>
              <td className="meta-val">{poMeta.poType}</td>
              <td className="meta-lbl">Revision No.</td>
              <td className="meta-val">{poMeta.revisionNo}</td>
            </tr>
            <tr>
              <td className="meta-lbl">Project</td>
              <td className="meta-val">{poMeta.project}</td>
              <td className="meta-lbl">Make</td>
              <td className="meta-val">{poMeta.make}</td>
            </tr>
            <tr>
              <td className="meta-lbl">Price Basis</td>
              <td className="meta-val">{poMeta.priceBasis}</td>
              <td className="meta-lbl">Currency</td>
              <td className="meta-val">{poMeta.currency}</td>
            </tr>
            <tr>
              <td className="meta-lbl">Supply Type</td>
              <td className="meta-val">{poMeta.supplyType}</td>
              <td className="meta-lbl">Place of Supply</td>
              <td className="meta-val">{poMeta.placeOfSupply}</td>
            </tr>
          </tbody>
        </table>

        {/* Party Details 2 columns */}
        <div className="two-box-row">
          <div className="box-card">
            <div className="box-header">BUYER</div>
            <div className="box-body">
              <div className="strong-title">{buyer.name}</div>
              <div>{buyer.addr}</div>
              <div><b>GSTIN:</b> {buyer.gstin}</div>
              <div><b>PAN:</b> {buyer.pan}</div>
              <div><b>Tel:</b> {buyer.phone}</div>
            </div>
          </div>
          <div className="box-card">
            <div className="box-header">VENDOR / SUPPLIER</div>
            <div className="box-body">
              <div className="strong-title">{vendor.name}</div>
              <div>{vendor.addr}</div>
              {vendor.sub && <div className="muted">{vendor.sub}</div>}
              <div><b>GSTIN:</b> {vendor.gstin}</div>
              <div><b>PAN:</b> {vendor.pan}</div>
              <div><b>Tel / Email:</b> {vendor.phone}</div>
            </div>
          </div>
        </div>

        {/* Bill to & Ship to */}
        <div className="two-box-row" style={{ marginTop: 6 }}>
          <div className="box-card">
            <div className="box-header">BILL TO</div>
            <div className="box-body">
              <div className="strong-title">{buyer.name}</div>
              <div>{buyer.addr}</div>
              <div><b>GSTIN:</b> {buyer.gstin} &nbsp;|&nbsp; <b>State Code:</b> {buyer.stateCode || "10"}</div>
            </div>
          </div>
          <div className="box-card">
            <div className="box-header">SHIP TO / CONSIGNEE (PROJECT SITE)</div>
            <div className="box-body">
              <div className="strong-title">{consignee.name}</div>
              <div>{consignee.addr}</div>
              <div><b>Site Contact:</b> {consignee.contact}</div>
            </div>
          </div>
        </div>

        {/* Intro text */}
        <p className="po-intro-p">
          We are pleased to place this Purchase Order on you for the supply, installation, testing and commissioning
          of the {poMeta.make} VRF hot &amp; cold air-conditioning system detailed herein, against your offer referred below,
          at the prices and on the terms and conditions of this Purchase Order and its Annexure. Please acknowledge acceptance as per Clause 7.1.
        </p>

        {/* Vendor offer reference table */}
        <table className="pdf-table small-table">
          <thead>
            <tr>
              <th style={{ width: 30 }}>#</th>
              <th>Reference Document (Vendor Offer)</th>
              <th style={{ width: 220 }}>Offer Reference</th>
              <th style={{ width: 110 }}>Annexure</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="c">1</td>
              <td>Techno-commercial offer – {poMeta.project}, dated {fmtDate(poMeta.offerDate)}</td>
              <td>{poMeta.offerRef}</td>
              <td className="c">{poMeta.annexure}</td>
            </tr>
          </tbody>
        </table>

        {/* Summary Table */}
        <table className="exec-summary-tbl">
          <tbody>
            <tr>
              <td className="lbl">Part A – Equipment: Taxable Value</td>
              <td className="val">₹ {inrPlain(c.partATaxable)}</td>
            </tr>
            <tr>
              <td className="lbl" style={{ paddingLeft: 20 }}>Add: CGST @ 9%</td>
              <td className="val">₹ {inrPlain(c.cgst)}</td>
            </tr>
            <tr>
              <td className="lbl" style={{ paddingLeft: 20 }}>Add: SGST @ 9%</td>
              <td className="val">₹ {inrPlain(c.sgst)}</td>
            </tr>
            <tr className="sub-highlight">
              <td className="lbl">Part A – Total (incl. GST)</td>
              <td className="val">₹ {inrPlain(c.partATotal)}</td>
            </tr>
            <tr>
              <td className="lbl">Part B – Low-Side Installation, Testing &amp; Commissioning (Lump Sum, inclusive of all taxes)</td>
              <td className="val">₹ {inrPlain(c.partBAmount)}</td>
            </tr>
            <tr className="grand-highlight">
              <td className="lbl">TOTAL PURCHASE ORDER VALUE (A + B)</td>
              <td className="val">₹ {inrPlain(c.grandTotal)}</td>
            </tr>
          </tbody>
        </table>

        <div className="words-line">
          <b>In words:</b> {toWords(c.grandTotal)}
        </div>
        <div className="muted note-line">
          Prices are firm, F.O.R. project site, inclusive of packing, freight, transit insurance and unloading at site.
        </div>

        {/* Section 1 Price Schedule */}
        <div className="sec-banner">1. PRICE SCHEDULE</div>
        <table className="pdf-table">
          <thead>
            <tr>
              <th style={{ width: 40 }}>Part</th>
              <th>Description</th>
              <th style={{ width: 70 }}>HSN/SAC‡</th>
              <th style={{ width: 95 }} className="r">Taxable (₹)</th>
              <th style={{ width: 90 }} className="r">CGST 9% (₹)</th>
              <th style={{ width: 90 }} className="r">SGST 9% (₹)</th>
              <th style={{ width: 105 }} className="r">Total (₹)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="c bold">A</td>
              <td>
                <b>Supply of {poMeta.make} VRF System – 216 HP, Hot &amp; Cold</b><br />
                <span className="muted">Outdoor units (18 HP) + indoor units (7.5 TR duct type) + accessories</span>
              </td>
              <td className="c">8415</td>
              <td className="r">{inrPlain(c.partATaxable)}</td>
              <td className="r">{inrPlain(c.cgst)}</td>
              <td className="r">{inrPlain(c.sgst)}</td>
              <td className="r bold">{inrPlain(c.partATotal)}</td>
            </tr>
            <tr>
              <td className="c bold">B</td>
              <td>
                <b>Low-Side Installation, Testing &amp; Commissioning</b><br />
                <span className="muted">Lump sum, inclusive of all taxes (as per offer)</span>
              </td>
              <td className="c">{poMeta.partBHsn || "9954"}</td>
              <td className="c muted">Lump sum</td>
              <td className="c muted">Included</td>
              <td className="c muted">Included</td>
              <td className="r bold">{inrPlain(c.partBAmount)}</td>
            </tr>
            <tr className="total-row">
              <td colSpan="6" className="r bold">TOTAL</td>
              <td className="r bold">₹ {inrPlain(c.grandTotal)}</td>
            </tr>
          </tbody>
        </table>
        <div className="footnote-p">
          ‡ HSN/SAC indicative; the Vendor shall state the correct HSN/SAC and applicable GST rate on each tax invoice.
          For Part B, the Vendor shall show the taxable value and GST separately on the invoice; the total shall not exceed the lump-sum amount above.
        </div>

        {renderFooter()}
      </div>

      {/* ==================== PAGE 2 ==================== */}
      <div className="pdf-page">
        {renderHeader(2)}
        {renderTopDivider()}

        <div className="sec-banner">2. BILL OF QUANTITIES &amp; RATES</div>
        <div className="sub-banner-title">
          2.1 Part A – Supply of Equipment ({poMeta.make} VRF, {poMeta.project})
        </div>
        <div className="banner-subtext">
          Offer: {poMeta.offerRef} dated {fmtDate(poMeta.offerDate)} &nbsp;|&nbsp; Subject: Full Duty Series &nbsp;|&nbsp; Location: Muzaffarpur
        </div>

        {/* Detailed BOQ Table */}
        <table className="pdf-table boq-table">
          <thead>
            <tr>
              <th style={{ width: 35 }}>Sr.</th>
              <th style={{ width: 120 }}>Model No.</th>
              <th>Description</th>
              <th style={{ width: 45 }} className="c">Qty</th>
              <th style={{ width: 45 }} className="c">UoM</th>
              <th style={{ width: 90 }} className="r">Unit Rate (₹)</th>
              <th style={{ width: 100 }} className="r">Amount (₹)</th>
            </tr>
          </thead>
          <tbody>
            {groups.map((g) => (
              <>
                <tr key={"g-" + g.name} className="cat-header-row">
                  <td colSpan="7"><b>{g.name}</b></td>
                </tr>
                {g.rows.map((r) => {
                  serialCounter++;
                  return (
                    <tr key={r.id}>
                      <td className="c">{serialCounter}</td>
                      <td><b>{r.code || "—"}</b></td>
                      <td>{r.name}</td>
                      <td className="c">{r.qty}</td>
                      <td className="c">{r.unit}</td>
                      <td className="r">{inrPlain(r.rate)}</td>
                      <td className="r">{inrPlain(r.gross)}</td>
                    </tr>
                  );
                })}
              </>
            ))}
            <tr className="boq-sum-row">
              <td colSpan="6" className="r bold">Total for Equipment (Taxable Value)</td>
              <td className="r bold">{inrPlain(c.partATaxable)}</td>
            </tr>
            <tr className="boq-tax-row">
              <td colSpan="6" className="r">CGST @ 9%</td>
              <td className="r">{inrPlain(c.cgst)}</td>
            </tr>
            <tr className="boq-tax-row">
              <td colSpan="6" className="r">SGST @ 9%</td>
              <td className="r">{inrPlain(c.sgst)}</td>
            </tr>
            <tr className="boq-grand-row">
              <td colSpan="6" className="r bold">Grand Total for Equipment – Part A</td>
              <td className="r bold">₹ {inrPlain(c.partATotal)}</td>
            </tr>
          </tbody>
        </table>
        <div className="footnote-p">
          † The offer lists model UTY-LNHGZ1 for both the cordless remote (₹1,700) and the controller remote (₹88,000). The Vendor shall confirm the correct model number of the controller (central controller) before dispatch.
        </div>

        {/* Part B Table */}
        <div className="sub-banner-title" style={{ marginTop: 10 }}>
          2.2 Part B – Low-Side Installation, Testing &amp; Commissioning
        </div>
        <table className="pdf-table">
          <thead>
            <tr>
              <th style={{ width: 35 }}>Sr.</th>
              <th>Scope of Work</th>
              <th style={{ width: 60 }} className="c">Qty</th>
              <th style={{ width: 110 }} className="r">Amount (₹)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="c">1</td>
              <td>
                {poMeta.partBDesc}<br />
                <span className="muted" style={{ fontSize: 9.5 }}>{poMeta.partBExcludes}</span>
              </td>
              <td className="c bold">1 Lot</td>
              <td className="r bold">{inrPlain(c.partBAmount)}</td>
            </tr>
            <tr className="boq-grand-row">
              <td colSpan="3" className="r bold">Total – Part B (Lump Sum, inclusive of all taxes)</td>
              <td className="r bold">₹ {inrPlain(c.partBAmount)}</td>
            </tr>
          </tbody>
        </table>
        <div className="footnote-p">
          Copper piping, duct work and grilles/diffusers are lump-sum items. Final routing and quantities shall be as per the drawings approved by the Buyer; no extra claim shall be admissible for the scope described above.
        </div>

        {/* Section 3 Commercial Terms */}
        <div className="sec-banner" style={{ marginTop: 10 }}>3. COMMERCIAL TERMS</div>
        <table className="terms-grid-table">
          <tbody>
            {commercialTerms.map((t) => (
              <tr key={t.term}>
                <td className="term-name">{t.term}</td>
                <td className="term-desc">{t.desc}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {renderFooter()}
      </div>

      {/* ==================== PAGE 3 ==================== */}
      <div className="pdf-page">
        {renderHeader(3)}
        {renderTopDivider()}

        <div className="sec-banner">4. SCOPE &amp; RESPONSIBILITY MATRIX</div>
        <table className="pdf-table matrix-table">
          <thead>
            <tr>
              <th style={{ width: 35 }}>#</th>
              <th>Activity</th>
              <th style={{ width: 110 }} className="c">
                {shortPartyName(vendor.name, "Vendor")}
                <br />
                (Vendor)
              </th>
              <th style={{ width: 110 }} className="c">
                {shortPartyName(buyer.name, "Buyer")}
                <br />
                (Buyer)
              </th>
            </tr>
          </thead>
          <tbody>
            {SCOPE_MATRIX.map((m) => (
              <tr key={m.id}>
                <td className="c">{m.id}</td>
                <td>{m.activity}</td>
                <td className="c bold">{m.vendor}</td>
                <td className="c bold">{m.buyer}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="footnote-p">
          The Vendor shall give the Buyer, in writing and within 7 days of PO acceptance, the power requirement, ODU structure loads and civil requirements, so that the Buyer's scope can be completed in time.
        </div>

        <div className="sec-banner" style={{ marginTop: 10 }}>5. DOCUMENTS TO ACCOMPANY EACH DISPATCH / INVOICE</div>
        <ul className="bullet-list">
          {dispatchDocs.map((d, i) => (
            <li key={i}>{d}</li>
          ))}
        </ul>

        <div className="sec-banner" style={{ marginTop: 10 }}>6. VENDOR BANK DETAILS (AS PER OFFER)</div>
        <table className="pdf-table bank-table">
          <tbody>
            <tr>
              <td style={{ width: 180 }} className="lbl">Beneficiary Name</td>
              <td className="bold">{vendor.bankBeneficiary || vendor.name}</td>
            </tr>
            <tr>
              <td className="lbl">Bank</td>
              <td className="bold">{vendor.bankName}</td>
            </tr>
            <tr>
              <td className="lbl">Account Number</td>
              <td className="bold">{vendor.bankAccount}</td>
            </tr>
            <tr>
              <td className="lbl">IFSC</td>
              <td className="bold">{vendor.bankIfsc}</td>
            </tr>
          </tbody>
        </table>
        <div className="footnote-p">
          Any change in the above bank details shall be acted upon only on receipt of a written request on the Vendor's letterhead, signed by its authorised signatory and confirmed by telephone.
        </div>

        <div className="sec-banner" style={{ marginTop: 10 }}>7. GENERAL TERMS AND CONDITIONS</div>
        <div className="terms-flow">
          {GENERAL_TERMS.slice(0, 6).map((g) => (
            <div key={g.num} className="term-clause">
              <b>{g.num} {g.title}:</b> {g.text}
            </div>
          ))}
        </div>

        {renderFooter()}
      </div>

      {/* ==================== PAGE 4 ==================== */}
      <div className="pdf-page">
        {renderHeader(4)}
        {renderTopDivider()}

        <div className="terms-flow" style={{ marginTop: 6 }}>
          {GENERAL_TERMS.slice(6).map((g) => (
            <div key={g.num} className="term-clause">
              <b>{g.num} {g.title}:</b> {g.text}
            </div>
          ))}
        </div>

        <div className="sec-banner" style={{ marginTop: 12 }}>8. ENCLOSURES</div>
        <ul className="bullet-list">
          <li>Annexure 1 – Vendor offer Ref. {poMeta.offerRef} dated {fmtDate(poMeta.offerDate)}: {poMeta.project}</li>
        </ul>

        {/* Signatures Section */}
        <div className="auth-header">AUTHORISATION</div>
        <div className="for-company">For {buyer.name}</div>

        <div
          className="sig-row"
          style={{ gridTemplateColumns: `repeat(${signatories.length || 1}, minmax(0, 1fr))` }}
        >
          {signatories.map((s, i) => (
            <div key={s.id || i} className="sig-box">
              <div className="sig-img-container">
                {s.sigImg ? (
                  <img src={s.sigImg} alt={s.name} className="sig-scanned-img" />
                ) : (
                  <div style={{ height: 44 }}></div>
                )}
              </div>
              <div className="sig-line"></div>
              <div className="sig-role bold">{s.role}</div>
              <div className="sig-dept muted">{s.dept}</div>
              <div className="sig-meta">Name: {s.name}</div>
              <div className="sig-meta">Date: {s.date}</div>
            </div>
          ))}
        </div>

        {/* Vendor Acceptance Box */}
        <div className="vendor-acceptance-card">
          <div className="va-title">VENDOR'S ACCEPTANCE</div>
          <div className="va-text">
            We, <b>{vendor.name}</b>, hereby accept this Purchase Order No. <b>{poMeta.poNumber}</b> dated <b>{fmtDate(poMeta.poDate)}</b> together with all its terms, conditions and annexure.
          </div>
          <div className="va-fields">
            <span>Authorised Signatory: ____________________</span>
            <span>Name &amp; Designation: ____________________</span>
            <span>Date: ____________</span>
            <span>Seal</span>
          </div>
        </div>

        <div className="end-doc-msg">— End of Purchase Order —</div>

        {renderFooter()}
      </div>
    </div>
  );
}
