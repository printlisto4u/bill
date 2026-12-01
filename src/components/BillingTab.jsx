import { useMemo, useRef, useState } from "react";
import InvoicePreview from "./InvoicePreview.jsx";
import GlamSuggaPreview from "./GlamSuggaPreview.jsx";
import { GST_RATES, STATES, UNITS } from "../data.js";
import { calcLine, compute, fmtDate, inr, uid } from "../utils.js";
import { downloadDocumentPdf } from "../pdfExport.js";

const lineFromProduct = (p, qty = 1) => ({
  id: uid(),
  pid: p._id || p.id,
  name: p.name,
  code: p.code || "",
  category: p.category || "ACCESSORIES",
  categoryKey: p.categoryKey || "",
  hsn: p.hsn || "8415",
  unit: p.unit || "Nos",
  qty,
  rate: p.rate || 0,
  disc: 0,
  gst: p.gst ?? 18,
  taxIncl: !!p.taxIncl,
  italic: !!p.italic,
});

export default function BillingTab({
  company,
  templateType,
  setTemplateType,
  templateConfig,
  buyer,
  setBuyer,
  vendor,
  setVendor,
  consignee,
  setConsignee,
  poMeta,
  setPoMeta,
  products,
  lines,
  setLines,
  signatories,
  setSignatories,
  bills,
  editingId,
  setEditingId,
  onSaveInvoice,
  onDeleteInvoice,
  onNewInvoice,
}) {
  const [view, setView] = useState("make"); // make | saved
  const [pick, setPick] = useState("");
  const [toast, setToast] = useState("");
  const [saving, setSaving] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const previewRef = useRef(null);

  const flash = (m) => {
    setToast(m);
    setTimeout(() => setToast(""), 2600);
  };

  const calc = useMemo(
    () => compute(buyer, vendor, lines, poMeta),
    [buyer, vendor, lines, poMeta]
  );

  const isGlam = templateType === "glam_po";

  const updBuyer = (k) => (e) => setBuyer({ ...buyer, [k]: e.target.value });
  const updVendor = (k) => (e) => setVendor({ ...vendor, [k]: e.target.value });
  const updConsignee = (k) => (e) => setConsignee({ ...consignee, [k]: e.target.value });
  const updMeta = (k) => (e) => {
    const val = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    setPoMeta({ ...poMeta, [k]: val });
  };

  const updLine = (id, k, v) =>
    setLines(lines.map((l) => (l.id === id ? { ...l, [k]: v } : l)));

  const addPick = () => {
    const p = products.find((x) => (x._id || x.id) === pick);
    if (!p) return;
    setLines([...lines, lineFromProduct(p, 1)]);
    setPick("");
  };

  const addCustomLine = () => {
    setLines([
      ...lines,
      {
        id: uid(),
        name: "",
        code: "",
        category: isGlam ? "ACCESSORIES" : "C. Accessories",
        categoryKey: isGlam ? "C." : "",
        hsn: "8415",
        unit: "Nos",
        qty: 1,
        rate: 0,
        disc: 0,
        gst: 18,
        taxIncl: false,
        italic: false,
      },
    ]);
  };

  const termsList = Array.isArray(poMeta.terms) ? poMeta.terms : [];
  const updTerm = (idx, value) => {
    const next = [...termsList];
    next[idx] = value;
    setPoMeta({ ...poMeta, terms: next });
  };
  const addTerm = () => {
    setPoMeta({
      ...poMeta,
      terms: [...termsList, `${termsList.length + 1}. `],
    });
  };
  const removeTerm = (idx) => {
    setPoMeta({
      ...poMeta,
      terms: termsList.filter((_, i) => i !== idx),
    });
  };

  const catalogCategories = [...new Set(products.map((p) => p.category || "Other"))];

  const handleSave = async () => {
    if (!buyer.name?.trim()) return flash("Company name is required");
    setSaving(true);
    try {
      const payload = {
        templateType,
        invoiceNumber: poMeta.poNumber || "",
        invoiceDate: poMeta.poDate || new Date().toISOString().slice(0, 10),
        documentTitle: templateConfig?.documentTitle || "PURCHASE ORDER",
        buyer,
        vendor,
        consignee,
        poMeta,
        signatories,
        lines,
        total: isGlam ? calc.partATotal : calc.grandTotal,
      };
      await onSaveInvoice(payload);
      flash("Saved to MongoDB! ✔");
    } catch (err) {
      flash("Error: " + (err.message || "Failed to save"));
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!previewRef.current) return;
    setDownloading(true);
    try {
      const baseName = `${buyer.name || "Company"}_${poMeta.poNumber || "PO"}`;
      await downloadDocumentPdf(previewRef.current, `${baseName}.pdf`);
      flash("PDF downloaded successfully! ✔");
    } catch (err) {
      console.error(err);
      flash("PDF export failed: " + (err.message || "Try Print PDF"));
    } finally {
      setDownloading(false);
    }
  };

  const onOpenBill = (b) => {
    if (b.templateType && setTemplateType) setTemplateType(b.templateType);
    if (b.buyer) setBuyer(b.buyer);
    if (b.vendor) setVendor(b.vendor);
    if (b.consignee) setConsignee(b.consignee);
    if (b.poMeta) setPoMeta(b.poMeta);
    if (b.signatories?.length) setSignatories(b.signatories);
    setLines(b.lines || []);
    setEditingId(b._id || b.id);
    setView("make");
    flash(`Loaded: ${b.invoiceNumber || b.poMeta?.poNumber || "Invoice"}`);
  };

  const handleDeleteBill = async (id) => {
    if (!confirm("Delete this saved invoice from MongoDB?")) return;
    try {
      await onDeleteInvoice(id);
      flash("Deleted saved invoice");
    } catch (err) {
      flash("Delete failed: " + err.message);
    }
  };

  if (view === "saved") {
    return (
      <div className="page">
        <div className="page-head">
          <div>
            <h1>Saved Invoices &amp; Purchase Orders — {company?.name}</h1>
            <p>Persisted in MongoDB (`bill_saas`). Open any record to edit or download PDF.</p>
          </div>
          <div className="actions">
            <button
              className="btn"
              onClick={() => {
                onNewInvoice();
                setView("make");
              }}
            >
              + Create New
            </button>
            <button className="btn primary" onClick={() => setView("make")}>
              ← Back to Editor
            </button>
          </div>
        </div>
        <div className="card">
          <table className="grid-tbl">
            <thead>
              <tr>
                <th>PO / Ref No.</th>
                <th>Date</th>
                <th>To / Counterparty</th>
                <th>Template</th>
                <th className="r">Grand Total</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {bills.map((x) => {
                const bid = x._id || x.id;
                return (
                  <tr key={bid}>
                    <td>
                      <b>{x.invoiceNumber || x.poMeta?.poNumber || "—"}</b>
                      {x.isDemoSeed && <span className="pill-seed">Demo Seed</span>}
                    </td>
                    <td>{fmtDate(x.invoiceDate || x.poMeta?.poDate)}</td>
                    <td>{x.poMeta?.toParty || x.vendor?.name || "—"}</td>
                    <td>
                      <span className="sig-badge">
                        {x.templateType === "glam_po" ? "1-Page BOQ" : "4-Page PO"}
                      </span>
                    </td>
                    <td className="r bold">{inr(x.total)}</td>
                    <td className="nowrap">
                      <button className="btn sm primary" onClick={() => onOpenBill(x)}>
                        Open / PDF
                      </button>{" "}
                      <button className="btn sm danger" onClick={() => handleDeleteBill(bid)}>
                        Delete
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!bills.length && (
            <p className="hint">No saved invoices yet for this company. Save one from the editor!</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="page wide">
      <div className="page-head no-print">
        <div>
          <h1>
            {buyer.name} — {templateConfig?.documentTitle || "Purchase Order"}
          </h1>
          <p>
            Edit items, quantities, rates, and details below. The live PDF updates instantly and saves to MongoDB.
          </p>
        </div>
        <div className="actions">
          <div className="tpl-toggle-group" title="Switch PDF Format">
            <button
              type="button"
              className={"btn sm" + (!isGlam ? " primary" : " ghost")}
              onClick={() => setTemplateType("detailed_4page_po")}
            >
              4-Page PO
            </button>
            <button
              type="button"
              className={"btn sm" + (isGlam ? " primary" : " ghost")}
              onClick={() => setTemplateType("glam_po")}
            >
              1-Page BOQ
            </button>
          </div>
          <button className="btn" onClick={() => setView("saved")}>
            Saved ({bills.length})
          </button>
          <button
            className="btn ghost"
            onClick={() => {
              onNewInvoice();
              flash("Started a new invoice draft");
            }}
          >
            + New
          </button>
          <button className="btn primary" onClick={handleSave} disabled={saving}>
            {saving ? "Saving..." : editingId ? "💾 Update in DB" : "💾 Save to DB"}
          </button>
          <button
            className="btn"
            style={{ background: "#0f172a", color: "#fff", borderColor: "#0f172a" }}
            onClick={handleDownloadPdf}
            disabled={downloading}
          >
            {downloading ? "Generating PDF..." : "⬇ Download PDF"}
          </button>
          <button className="btn" onClick={() => window.print()}>
            🖨 Print PDF
          </button>
        </div>
      </div>

      <div className="layout">
        {/* ================= LEFT FORM CONTROLS ================= */}
        <section className="form no-print">
          {isGlam ? (
            <>
              {/* 1. Glam Sugga Header & Recipient */}
              <div className="card">
                <h2>1. Document Header, Recipient &amp; Subject</h2>
                <div className="grid2">
                  <label>
                    Top-Right Reference / PO No.
                    <input value={poMeta.poNumber || ""} onChange={updMeta("poNumber")} />
                  </label>
                  <label>
                    Printed Timestamp Line
                    <input
                      value={poMeta.printedAt || ""}
                      onChange={updMeta("printedAt")}
                      placeholder="Printed on 30-11-2026 at 18:10"
                    />
                  </label>
                  <label>
                    Top-Left Organization
                    <input
                      value={poMeta.topLeftOrg || ""}
                      onChange={updMeta("topLeftOrg")}
                      placeholder="e.g. FUJITSU GENERAL (INDIA) PRIVATE LIMITED"
                    />
                  </label>
                  <label>
                    Top-Left City
                    <input
                      value={poMeta.topLeftCity || ""}
                      onChange={updMeta("topLeftCity")}
                      placeholder="e.g. CHENNAI"
                    />
                  </label>
                  <label>
                    To Label
                    <input value={poMeta.toHeading || "TO,"} onChange={updMeta("toHeading")} />
                  </label>
                  <label>
                    To Party / Vendor
                    <input
                      value={poMeta.toParty || ""}
                      onChange={updMeta("toParty")}
                      placeholder="e.g. HVAC INDIA PVT LTD,PATNA"
                    />
                  </label>
                  <label className="full">
                    Subject Line
                    <input
                      value={poMeta.subject || ""}
                      onChange={updMeta("subject")}
                      placeholder="SUBJECT: FULL DUTY - VC5 & J4L SERIES"
                    />
                  </label>
                  <label>
                    Section No.
                    <input value={poMeta.sectionRoman || "I"} onChange={updMeta("sectionRoman")} />
                  </label>
                  <label>
                    Equipment Section Heading
                    <input
                      value={poMeta.equipmentHeading || ""}
                      onChange={updMeta("equipmentHeading")}
                    />
                  </label>
                  <label className="full">
                    Sub-Heading
                    <input
                      value={poMeta.equipmentSubHeading || ""}
                      onChange={updMeta("equipmentSubHeading")}
                    />
                  </label>
                  <label className="full">
                    Intro Description
                    <textarea
                      rows="2"
                      value={poMeta.equipmentIntro || ""}
                      onChange={updMeta("equipmentIntro")}
                    />
                  </label>
                </div>
              </div>
            </>
          ) : (
            <>
              {/* 1. 4-Page Detailed PO Details */}
              <div className="card">
                <h2>1. Document &amp; PO Details</h2>
                <div className="grid2">
                  <label>
                    PO Number
                    <input value={poMeta.poNumber || ""} onChange={updMeta("poNumber")} />
                  </label>
                  <label>
                    PO Date
                    <input type="date" value={poMeta.poDate || ""} onChange={updMeta("poDate")} />
                  </label>
                  <label>
                    PO Type
                    <input value={poMeta.poType || ""} onChange={updMeta("poType")} />
                  </label>
                  <label>
                    Revision No.
                    <input value={poMeta.revisionNo || ""} onChange={updMeta("revisionNo")} />
                  </label>
                  <label className="full">
                    Project Name
                    <input value={poMeta.project || ""} onChange={updMeta("project")} />
                  </label>
                  <label>
                    Make / Brand
                    <input value={poMeta.make || ""} onChange={updMeta("make")} />
                  </label>
                  <label>
                    Price Basis
                    <input value={poMeta.priceBasis || ""} onChange={updMeta("priceBasis")} />
                  </label>
                  <label>
                    Supply Type
                    <input value={poMeta.supplyType || ""} onChange={updMeta("supplyType")} />
                  </label>
                  <label>
                    Place of Supply
                    <input value={poMeta.placeOfSupply || ""} onChange={updMeta("placeOfSupply")} />
                  </label>
                  <label>
                    Offer Reference
                    <input value={poMeta.offerRef || ""} onChange={updMeta("offerRef")} />
                  </label>
                  <label>
                    Offer Date
                    <input
                      type="date"
                      value={poMeta.offerDate || ""}
                      onChange={updMeta("offerDate")}
                    />
                  </label>
                </div>
              </div>

              {/* 2. Buyer, Vendor & Consignee (4-Page PO) */}
              <div className="card">
                <h2>2. Parties (Buyer, Vendor, Consignee)</h2>
                <div className="grid2">
                  <label className="full">
                    Buyer Name
                    <input value={buyer.name || ""} onChange={updBuyer("name")} />
                  </label>
                  <label>
                    Buyer GSTIN
                    <input value={buyer.gstin || ""} onChange={updBuyer("gstin")} />
                  </label>
                  <label>
                    Buyer State
                    <select value={buyer.state || "Bihar"} onChange={updBuyer("state")}>
                      {STATES.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </label>
                  <label className="full">
                    Buyer Address
                    <textarea rows="2" value={buyer.addr || ""} onChange={updBuyer("addr")} />
                  </label>

                  <label className="full" style={{ borderTop: "1px solid #eee", paddingTop: 8 }}>
                    Vendor / Supplier Name
                    <input value={vendor.name || ""} onChange={updVendor("name")} />
                  </label>
                  <label>
                    Vendor GSTIN
                    <input value={vendor.gstin || ""} onChange={updVendor("gstin")} />
                  </label>
                  <label>
                    Vendor Phone
                    <input value={vendor.phone || ""} onChange={updVendor("phone")} />
                  </label>
                  <label className="full">
                    Vendor Address
                    <textarea rows="2" value={vendor.addr || ""} onChange={updVendor("addr")} />
                  </label>

                  <label className="full" style={{ borderTop: "1px solid #eee", paddingTop: 8 }}>
                    Consignee / Site Name
                    <input value={consignee.name || ""} onChange={updConsignee("name")} />
                  </label>
                  <label className="full">
                    Consignee Site Contact
                    <input value={consignee.contact || ""} onChange={updConsignee("contact")} />
                  </label>
                  <label className="full">
                    Consignee Address
                    <textarea rows="2" value={consignee.addr || ""} onChange={updConsignee("addr")} />
                  </label>
                </div>
              </div>
            </>
          )}

          {/* Equipment / Line Items */}
          <div className="card">
            <div className="row-between">
              <h2>
                {isGlam ? "2. Equipment BOQ Items" : "3. Part A – Equipment BOQ"} ({lines.length} items)
              </h2>
              <button className="btn sm" onClick={addCustomLine}>
                + Custom Row
              </button>
            </div>

            <div className="pickrow" style={{ marginBottom: 12 }}>
              <select value={pick} onChange={(e) => setPick(e.target.value)}>
                <option value="">Choose item from company catalog…</option>
                {catalogCategories.map((cat) => (
                  <optgroup key={cat} label={cat}>
                    {products
                      .filter((p) => (p.category || "Other") === cat)
                      .map((p) => {
                        const pid = p._id || p.id;
                        return (
                          <option key={pid} value={pid}>
                            {p.code ? p.code + " — " : ""}
                            {p.name.split("\n")[0]} (₹{p.rate})
                          </option>
                        );
                      })}
                  </optgroup>
                ))}
              </select>
              <button className="btn primary" disabled={!pick} onClick={addPick}>
                + Add
              </button>
            </div>

            <div className="table-wrap">
              <table className="grid-tbl">
                <thead>
                  <tr>
                    <th>Description</th>
                    <th>Category</th>
                    <th>Unit</th>
                    <th>Qty</th>
                    <th>Rate (₹)</th>
                    <th>GST</th>
                    <th className="r">Amount</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {lines.map((l) => (
                    <tr key={l.id}>
                      <td>
                        <textarea
                          rows={String(l.name || "").includes("\n") ? 3 : 1}
                          value={l.name}
                          onChange={(e) => updLine(l.id, "name", e.target.value)}
                          placeholder="Item description"
                          style={{ minWidth: 165, fontSize: 11.5 }}
                        />
                        {!isGlam && (
                          <input
                            value={l.code || ""}
                            onChange={(e) => updLine(l.id, "code", e.target.value)}
                            placeholder="Model No."
                            style={{ minWidth: 110, marginTop: 3, fontSize: 11 }}
                          />
                        )}
                      </td>
                      <td>
                        <input
                          value={l.category || ""}
                          onChange={(e) => updLine(l.id, "category", e.target.value)}
                          style={{ width: 95 }}
                        />
                      </td>
                      <td>
                        <select
                          value={l.unit || "Nos"}
                          onChange={(e) => updLine(l.id, "unit", e.target.value)}
                          style={{ width: 58 }}
                        >
                          {UNITS.map((u) => (
                            <option key={u}>{u}</option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={l.qty}
                          onChange={(e) => updLine(l.id, "qty", e.target.value)}
                          style={{ width: 48 }}
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={l.rate}
                          onChange={(e) => updLine(l.id, "rate", e.target.value)}
                          style={{ width: 80 }}
                        />
                      </td>
                      <td>
                        <select
                          value={l.gst}
                          onChange={(e) => updLine(l.id, "gst", e.target.value)}
                          style={{ width: 56 }}
                        >
                          {GST_RATES.map((r) => (
                            <option key={r} value={r}>
                              {r}%
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="r bold nowrap">{inr(calcLine(l).gross)}</td>
                      <td>
                        <button
                          className="x"
                          title="Remove item"
                          onClick={() => setLines(lines.filter((x) => x.id !== l.id))}
                        >
                          ×
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!lines.length && (
                <p className="hint">No items yet. Pick from catalog or click + Custom Row.</p>
              )}
            </div>
          </div>

          {isGlam ? (
            <>
              {/* 3. Terms & Conditions (Glam Sugga) */}
              <div className="card">
                <div className="row-between">
                  <h2>3. Terms &amp; Conditions</h2>
                  <button className="btn sm" onClick={addTerm}>
                    + Add Term
                  </button>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  {termsList.map((t, idx) => (
                    <div key={idx} style={{ display: "flex", gap: 6, alignItems: "center" }}>
                      <input
                        value={t}
                        onChange={(e) => updTerm(idx, e.target.value)}
                        placeholder={`Term #${idx + 1}`}
                      />
                      <button className="x" onClick={() => removeTerm(idx)} title="Remove">
                        ×
                      </button>
                    </div>
                  ))}
                </div>
                <div className="grid2" style={{ marginTop: 10 }}>
                  <label>
                    Total Row Label
                    <input
                      value={poMeta.totalLabel || "Total For Equipments"}
                      onChange={updMeta("totalLabel")}
                    />
                  </label>
                  <label>
                    GST Row Label
                    <input
                      value={poMeta.gstLabel || "GST @ 18%"}
                      onChange={updMeta("gstLabel")}
                    />
                  </label>
                  <label className="full">
                    Grand Total Label
                    <input
                      value={poMeta.grandTotalLabel || "GRAND TOTAL FOR EQUIPMENTS"}
                      onChange={updMeta("grandTotalLabel")}
                    />
                  </label>
                </div>
              </div>

              {/* 4. Billing Details & Delivery Address */}
              <div className="card">
                <h2>4. Billing Details &amp; Delivery Address</h2>
                <div className="grid2">
                  <label className="full">
                    Billing Title
                    <input
                      value={poMeta.billingTitle || buyer.subtitle || buyer.name || ""}
                      onChange={updMeta("billingTitle")}
                    />
                  </label>
                  <label className="full">
                    Billing Address
                    <textarea
                      rows="2"
                      value={poMeta.billingAddr || buyer.addr || ""}
                      onChange={updMeta("billingAddr")}
                    />
                  </label>
                  <label>
                    Billing GSTIN
                    <input
                      value={poMeta.billingGst || buyer.gstin || ""}
                      onChange={updMeta("billingGst")}
                    />
                  </label>
                  <label>
                    Billing Mobile
                    <input
                      value={poMeta.billingMob || buyer.phone || ""}
                      onChange={updMeta("billingMob")}
                    />
                  </label>

                  <label className="full" style={{ borderTop: "1px solid #eee", paddingTop: 8 }}>
                    Delivery Company / Consignee Name
                    <input value={consignee.name || ""} onChange={updConsignee("name")} />
                  </label>
                  <label className="full">
                    Delivery Address (multi-line)
                    <textarea
                      rows="3"
                      value={consignee.addr || ""}
                      onChange={updConsignee("addr")}
                    />
                  </label>
                </div>
              </div>
            </>
          ) : (
            /* Part B: Installation & Commissioning (4-Page PO) */
            <div className="card">
              <h2>4. Part B – Low-Side Installation &amp; Commissioning</h2>
              <label className="check">
                <input
                  type="checkbox"
                  checked={!!poMeta.includePartB}
                  onChange={updMeta("includePartB")}
                />
                <b>Include Part B in PO Calculation</b>
              </label>
              {poMeta.includePartB && (
                <div className="grid2" style={{ marginTop: 8 }}>
                  <label>
                    Part B Amount (Lump sum, ₹)
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={poMeta.partBAmount || 0}
                      onChange={updMeta("partBAmount")}
                    />
                  </label>
                  <label>
                    HSN / SAC
                    <input value={poMeta.partBHsn || "9954"} onChange={updMeta("partBHsn")} />
                  </label>
                  <label className="full">
                    Scope Description
                    <textarea
                      rows="2"
                      value={poMeta.partBDesc || ""}
                      onChange={updMeta("partBDesc")}
                    />
                  </label>
                  <label className="full">
                    Exclusions
                    <textarea
                      rows="2"
                      value={poMeta.partBExcludes || ""}
                      onChange={updMeta("partBExcludes")}
                    />
                  </label>
                </div>
              )}
            </div>
          )}
        </section>

        {/* ================= RIGHT LIVE PDF PREVIEW ================= */}
        <section className="preview">
          <div className="preview-top-bar no-print">
            <span>
              Live PDF Preview — {isGlam ? "1-Page Equipment BOQ PO" : "4-Page Capital Goods PO"}
            </span>
            <span className="badge">{isGlam ? "1 Page A4" : "4 Pages A4"}</span>
          </div>
          <div ref={previewRef}>
            {isGlam ? (
              <GlamSuggaPreview
                buyer={buyer}
                consignee={consignee}
                poMeta={poMeta}
                templateConfig={templateConfig}
                calc={calc}
              />
            ) : (
              <InvoicePreview
                buyer={buyer}
                vendor={vendor}
                consignee={consignee}
                poMeta={poMeta}
                signatories={signatories}
                calc={calc}
              />
            )}
          </div>
        </section>
      </div>

      <div className={"toast no-print" + (toast ? " show" : "")}>{toast}</div>
    </div>
  );
}
