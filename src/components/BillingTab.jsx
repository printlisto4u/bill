import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Plus, Printer, Download, Share2, Lock, XCircle, Trash2, CheckCircle2, Eye, Edit3 } from "lucide-react";
import BillPreview from "./BillPreview.jsx";
import OverlayBillPreview from "./OverlayBillPreview.jsx";
import ScaledPreviewFrame from "./ScaledPreviewFrame.jsx";
import BillsListPanel from "./BillsListPanel.jsx";
import { api } from "../api.js";
import { downloadDocumentPdf, shareDocumentPdf } from "../pdfExport.js";
import { computeInvoicePaise, formatINR, fromPaise, toPaise } from "../utils/money.js";

const blankItem = (defaultGst = 0) => ({
  _key: Math.random().toString(36).slice(2, 9),
  productId: null,
  name: "",
  nameHindi: "",
  hsn: "",
  unit: "Nos",
  qty: 1,
  rateRupees: "",
  discPercent: 0,
  gstPercent: defaultGst,
  taxIncl: false,
  saveToProducts: false,
});

export default function BillingTab({
  shop,
  userRole,
  customers,
  products,
  invoices,
  defaultTemplate,
  onReloadAll,
}) {
  const { t } = useTranslation();
  const [subTab, setSubTab] = useState("make"); // make | list
  const [mobilePane, setMobilePane] = useState("form"); // form | preview (used on <= 860px)
  const [editingInvoice, setEditingInvoice] = useState(null);
  const autoLoadedRef = useRef(false);

  const defaultType = shop?.gstEnabled ? "gst_invoice" : "simple_bill";
  const [docType, setDocType] = useState(defaultType);
  const [billDate, setBillDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [customerId, setCustomerId] = useState("");
  const [walkInName, setWalkInName] = useState("");
  const [walkInAddress, setWalkInAddress] = useState("");
  const [walkInGstin, setWalkInGstin] = useState("");
  const [walkInState, setWalkInState] = useState("");
  const [walkInStateCode, setWalkInStateCode] = useState("");
  const [quickCustOpen, setQuickCustOpen] = useState(false);
  const [quickCust, setQuickCust] = useState({ name: "", phone: "" });

  const [itemQuery, setItemQuery] = useState("");
  const [items, setItems] = useState([]);
  const [taxMode, setTaxMode] = useState("auto"); // auto | cgst_sgst | igst
  const [paidRupees, setPaidRupees] = useState("");
  const [notes, setNotes] = useState("");
  const [customFields, setCustomFields] = useState(
    () => (shop?.billSettings?.customFields || []).map((f) => ({ ...f }))
  );
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const previewRef = useRef(null);

  const selectedCustomer = customers.find((c) => c._id === customerId) || null;
  const isLocked = Boolean(editingInvoice?.cancelledAt);

  const suggestions = useMemo(() => {
    const q = itemQuery.trim().toLowerCase();
    if (!q) return products.slice(0, 6);
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.nameHindi || "").toLowerCase().includes(q) ||
          (p.code || "").toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [itemQuery, products]);

  const paiseItems = useMemo(
    () =>
      items.map((it) => ({
        ...it,
        rate: toPaise(it.rateRupees || 0),
        qty: Number(it.qty) || 1,
        discPercent: Number(it.discPercent) || 0,
        gstPercent: Number(it.gstPercent) || 0,
      })),
    [items]
  );

  const gstApplies =
    docType === "gst_invoice" ||
    docType === "credit_note" ||
    (docType !== "simple_bill" && Boolean(shop?.gstEnabled));

  const calc = useMemo(
    () =>
      computeInvoicePaise({
        items: paiseItems,
        shopState: shop?.state,
        customerState: selectedCustomer?.state || walkInState,
        shopStateCode: shop?.stateCode,
        customerStateCode: selectedCustomer?.stateCode || walkInStateCode,
        taxMode,
        gstEnabled: gstApplies,
      }),
    [
      paiseItems,
      shop?.state,
      shop?.stateCode,
      selectedCustomer?.state,
      selectedCustomer?.stateCode,
      walkInState,
      walkInStateCode,
      taxMode,
      gstApplies,
    ]
  );

  const applyGstToAllItems = (rate) => {
    setItems((prev) => prev.map((it) => ({ ...it, gstPercent: rate })));
  };

  const addProductItem = (p) => {
    setItems((prev) => [
      ...prev,
      {
        _key: Math.random().toString(36).slice(2, 9),
        productId: p._id,
        name: p.name,
        nameHindi: p.nameHindi || "",
        hsn: p.hsn || "",
        unit: p.unit || "Nos",
        qty: 1,
        rateRupees: String(fromPaise(p.rate)),
        discPercent: 0,
        gstPercent: p.gstPercent ?? 0,
        taxIncl: Boolean(p.taxIncl),
        saveToProducts: false,
      },
    ]);
    setItemQuery("");
  };

  const addCustomItem = () => {
    setItems((prev) => [
      ...prev,
      { ...blankItem(gstApplies ? 18 : 0), name: itemQuery.trim() },
    ]);
    setItemQuery("");
  };

  const updItem = (key, field, val) => {
    setItems((prev) => prev.map((it) => (it._key === key ? { ...it, [field]: val } : it)));
  };

  const removeItem = (key) => {
    setItems((prev) => prev.filter((it) => it._key !== key));
  };

  const resetForm = () => {
    setEditingInvoice(null);
    setDocType(defaultType);
    setBillDate(new Date().toISOString().slice(0, 10));
    setCustomerId("");
    setWalkInName("");
    setWalkInAddress("");
    setWalkInGstin("");
    setWalkInState("");
    setWalkInStateCode("");
    setItems([]);
    setTaxMode("auto");
    setPaidRupees("");
    setNotes("");
    setCustomFields((shop?.billSettings?.customFields || []).map((f) => ({ ...f })));
    setErr("");
    setMobilePane("form");
  };

  const handleQuickAddCustomer = async () => {
    if (!quickCust.name.trim()) return;
    try {
      const created = await api.createCustomer(quickCust);
      setCustomerId(created._id);
      setQuickCust({ name: "", phone: "" });
      setQuickCustOpen(false);
      await onReloadAll();
    } catch (e) {
      setErr(e.message);
    }
  };

  const handleSave = async (finalize = false) => {
    if (!items.length || items.every((i) => !i.name.trim())) {
      setErr("Add at least one item");
      return;
    }
    setSaving(true);
    setErr("");
    setMsg("");
    try {
      // Save any custom items marked "Save to items list"
      const finalItems = [];
      for (const it of items) {
        if (!it.name.trim()) continue;
        let productId = it.productId;
        const ratePaise = toPaise(it.rateRupees || 0);
        if (!productId && it.saveToProducts) {
          const createdProd = await api.createProduct({
            name: it.name.trim(),
            nameHindi: it.nameHindi || "",
            hsn: it.hsn || "",
            unit: it.unit || "Nos",
            rate: ratePaise,
            gstPercent: Number(it.gstPercent) || 0,
            taxIncl: Boolean(it.taxIncl),
          });
          productId = createdProd._id;
        }
        finalItems.push({
          productId: productId || null,
          name: it.name.trim(),
          nameHindi: it.nameHindi || "",
          hsn: it.hsn || "",
          unit: it.unit || "Nos",
          qty: Number(it.qty) || 1,
          rate: ratePaise,
          discPercent: Number(it.discPercent) || 0,
          gstPercent: Number(it.gstPercent) || 0,
          taxIncl: Boolean(it.taxIncl),
        });
      }

      const payload = {
        type: docType,
        date: billDate || undefined,
        customerId: customerId || null,
        customerSnapshot: selectedCustomer
          ? undefined
          : {
              name: walkInName.trim() || "Walk-in Customer",
              address: walkInAddress.trim(),
              gstin: walkInGstin.trim().toUpperCase(),
              state: walkInState.trim(),
              stateCode: walkInStateCode.trim(),
            },
        items: finalItems,
        taxMode,
        paid: toPaise(paidRupees || 0),
        customFields: customFields.filter((f) => f.key?.trim()),
        notes,
        isFinalized: false,
      };

      let saved;
      if (editingInvoice) {
        saved = await api.updateInvoice(editingInvoice._id, payload);
      } else {
        saved = await api.createInvoice(payload);
      }
      setEditingInvoice(saved);
      setMsg(`Saved ${saved.invoiceNumber}!`);
      await onReloadAll();
    } catch (e) {
      setErr(e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleCancelInvoice = async () => {
    if (!editingInvoice || !confirm("Cancel this bill? A Credit Note will be created for finalized GST bills.")) return;
    try {
      const res = await api.cancelInvoice(editingInvoice._id);
      setEditingInvoice(res.invoice);
      setMsg(res.creditNote ? `Cancelled & issued ${res.creditNote.invoiceNumber}` : "Bill cancelled");
      await onReloadAll();
    } catch (e) {
      setErr(e.message);
    }
  };

  const handleDeleteInvoice = async (id) => {
    if (!confirm("Delete this bill?")) return;
    try {
      await api.deleteInvoice(id);
      if (editingInvoice?._id === id) resetForm();
      await onReloadAll();
    } catch (e) {
      setErr(e.message);
    }
  };

  const loadInvoice = (inv) => {
    setEditingInvoice(inv);
    setDocType(inv.type);
    setBillDate(
      inv.date ? new Date(inv.date).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10)
    );
    setCustomerId(inv.customerId || "");
    setWalkInName(inv.customerId ? "" : inv.customerSnapshot?.name || "");
    setWalkInAddress(inv.customerId ? "" : inv.customerSnapshot?.address || "");
    setWalkInGstin(inv.customerId ? "" : inv.customerSnapshot?.gstin || "");
    setWalkInState(inv.customerId ? "" : inv.customerSnapshot?.state || "");
    setWalkInStateCode(inv.customerId ? "" : inv.customerSnapshot?.stateCode || "");
    setItems(
      (inv.items || []).map((it) => ({
        _key: Math.random().toString(36).slice(2, 9),
        productId: it.productId || null,
        name: it.name,
        nameHindi: it.nameHindi || "",
        hsn: it.hsn || "",
        unit: it.unit || "Nos",
        qty: it.qty,
        rateRupees: String(fromPaise(it.rate)),
        discPercent: it.discPercent || 0,
        gstPercent: it.gstPercent || 0,
        taxIncl: Boolean(it.taxIncl),
        saveToProducts: false,
      }))
    );
    setPaidRupees(inv.paid ? String(fromPaise(inv.paid)) : "");
    setTaxMode(inv.taxMode || "auto");
    setCustomFields(
      inv.customFields?.length
        ? inv.customFields.map((f) => ({ ...f }))
        : (shop?.billSettings?.customFields || []).map((f) => ({ ...f }))
    );
    setNotes(inv.notes || "");
    setSubTab("make");
  };

  // Auto-load the latest saved invoice once on initial mount so seeded shops display their bill immediately
  useEffect(() => {
    if (!autoLoadedRef.current && invoices.length > 0 && !editingInvoice && items.length === 0) {
      autoLoadedRef.current = true;
      loadInvoice(invoices[0]);
    }
  }, [invoices]);

  const previewInvoiceObj = {
    invoiceNumber: editingInvoice?.invoiceNumber || "DRAFT",
    date: billDate || editingInvoice?.date || new Date(),
    type: docType,
    customerSnapshot: selectedCustomer || {
      name: walkInName || "Walk-in Customer",
      address: walkInAddress,
      gstin: walkInGstin,
      state: walkInState,
      stateCode: walkInStateCode,
    },
    paid: toPaise(paidRupees || 0),
    customFields,
    notes,
  };

  return (
    <div className="stack-lg">
      <div className="subtab-bar">
        <button
          type="button"
          className={`subtab-btn ${subTab === "make" ? "active" : ""}`}
          onClick={() => setSubTab("make")}
        >
          🧾 {t("billing.newBill")}
        </button>
        <button
          type="button"
          className={`subtab-btn ${subTab === "list" ? "active" : ""}`}
          onClick={() => setSubTab("list")}
        >
          📋 {t("nav.bills")} ({invoices.length})
        </button>
      </div>

      {err && <div className="alert-error">{err}</div>}
      {msg && <div className="alert-info">{msg}</div>}

      {subTab === "make" ? (
        <>
          {/* Mobile-only Edit / Preview Toggle */}
          <div className="mobile-pane-switch">
            <button
              type="button"
              className={`subtab-btn ${mobilePane === "form" ? "active" : ""}`}
              onClick={() => setMobilePane("form")}
            >
              <Edit3 size={16} /> Edit Bill
            </button>
            <button
              type="button"
              className={`subtab-btn ${mobilePane === "preview" ? "active" : ""}`}
              onClick={() => setMobilePane("preview")}
            >
              <Eye size={16} /> Preview ({formatINR(calc.total)})
            </button>
          </div>

          <div className={`billing-grid mobile-pane-${mobilePane}`}>
          <div className="billing-form card stack-md">
            <div className="row-between">
              <h3>{editingInvoice ? editingInvoice.invoiceNumber : t("billing.newBill")}</h3>
              {editingInvoice && (
                <button type="button" className="btn-ghost-sm" onClick={resetForm}>
                  + {t("billing.newBill")}
                </button>
              )}
            </div>

            {isLocked && (
              <div className="alert-warn">
                <Lock size={16} /> Cancelled bill cannot be edited.
              </div>
            )}

            <div className="row-2">
              <label className="field">
                <span>{t("billing.docType")}</span>
                <select
                  value={docType}
                  disabled={isLocked}
                  onChange={(e) => setDocType(e.target.value)}
                >
                  <option value="simple_bill">{t("billing.types.simple_bill")}</option>
                  <option value="gst_invoice">{t("billing.types.gst_invoice")}</option>
                  <option value="quotation">{t("billing.types.quotation")}</option>
                  <option value="purchase_order">{t("billing.types.purchase_order")}</option>
                </select>
              </label>
              <label className="field">
                <span>Date</span>
                <input
                  type="date"
                  disabled={isLocked}
                  value={billDate}
                  onChange={(e) => setBillDate(e.target.value)}
                />
              </label>
            </div>

            {/* Step 1: Customer */}
            <div className="section-box">
              <div className="row-between">
                <b>{t("billing.selectCustomer")}</b>
                {!isLocked && (
                  <button
                    type="button"
                    className="btn-ghost-sm"
                    onClick={() => setQuickCustOpen(!quickCustOpen)}
                  >
                    {t("billing.quickAddCustomer")}
                  </button>
                )}
              </div>

              {quickCustOpen && (
                <div className="quick-add-box">
                  <input
                    placeholder={t("customers.name")}
                    value={quickCust.name}
                    onChange={(e) => setQuickCust({ ...quickCust, name: e.target.value })}
                  />
                  <input
                    placeholder={t("customers.phone")}
                    value={quickCust.phone}
                    onChange={(e) => setQuickCust({ ...quickCust, phone: e.target.value })}
                  />
                  <button type="button" className="btn-primary-sm" onClick={handleQuickAddCustomer}>
                    {t("common.save")}
                  </button>
                </div>
              )}

              <select
                value={customerId}
                disabled={isLocked}
                onChange={(e) => setCustomerId(e.target.value)}
              >
                <option value="">{t("billing.walkIn")}</option>
                {customers.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name} {c.phone ? `(${c.phone})` : ""}
                  </option>
                ))}
              </select>

              {!customerId && (
                <div className="stack-md" style={{ gap: 6 }}>
                  <input
                    placeholder="Walk-in / Party name"
                    disabled={isLocked}
                    value={walkInName}
                    onChange={(e) => setWalkInName(e.target.value)}
                  />
                  <input
                    placeholder="Party address (optional)"
                    disabled={isLocked}
                    value={walkInAddress}
                    onChange={(e) => setWalkInAddress(e.target.value)}
                  />
                  <div className="row-2">
                    <input
                      placeholder="Party GSTIN (optional)"
                      disabled={isLocked}
                      value={walkInGstin}
                      onChange={(e) => setWalkInGstin(e.target.value.toUpperCase())}
                    />
                    <input
                      placeholder="State Code (e.g. 07 / 10)"
                      disabled={isLocked}
                      value={walkInStateCode}
                      onChange={(e) => setWalkInStateCode(e.target.value)}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Step 2: Items with Hindi/English Autosuggest */}
            <div className="section-box">
              <b>{t("billing.addItems")}</b>
              {!isLocked && (
                <div className="autosuggest-wrap">
                  <div className="search-add-row">
                    <input
                      placeholder={t("billing.searchItem")}
                      value={itemQuery}
                      onChange={(e) => setItemQuery(e.target.value)}
                    />
                    <button type="button" className="btn-secondary-sm" onClick={addCustomItem}>
                      <Plus size={16} /> Custom
                    </button>
                  </div>
                  {itemQuery.trim() && (
                    <div className="suggestions-list">
                      {suggestions.map((p) => (
                        <button
                          key={p._id}
                          type="button"
                          className="suggestion-item"
                          onClick={() => addProductItem(p)}
                        >
                          <span>
                            {p.name} {p.nameHindi ? `(${p.nameHindi})` : ""}
                          </span>
                          <b>{formatINR(p.rate)}</b>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="items-stack">
                <datalist id="bill-unit-suggestions">
                  {["Nos", "Pcs", "Kg", "Gm", "Ltr", "Box", "Ream", "Set", "Meter", "Packet", "Dozen", "Bottle", "Sheet", "Roll", "Sq.Ft"].map((u) => (
                    <option key={u} value={u} />
                  ))}
                </datalist>
                {items.map((it) => (
                  <div key={it._key} className="item-card">
                    <div className="row-between" style={{ alignItems: "flex-start" }}>
                      <textarea
                        rows={String(it.name || "").includes("\n") ? 3 : 2}
                        className="item-name-input"
                        disabled={isLocked}
                        placeholder="Item description (multi-line supported)"
                        value={it.name}
                        onChange={(e) => updItem(it._key, "name", e.target.value)}
                      />
                      {!isLocked && (
                        <button
                          type="button"
                          className="btn-icon-danger"
                          onClick={() => removeItem(it._key)}
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                    <div className="item-nums-row">
                      <label>
                        <small>HSN</small>
                        <input
                          type="text"
                          disabled={isLocked}
                          placeholder="9900"
                          value={it.hsn}
                          onChange={(e) => updItem(it._key, "hsn", e.target.value)}
                        />
                      </label>
                      <label>
                        <small>{t("billing.qty")}</small>
                        <input
                          type="number"
                          min="0.01"
                          step="any"
                          disabled={isLocked}
                          value={it.qty}
                          onChange={(e) => updItem(it._key, "qty", e.target.value)}
                        />
                      </label>
                      <label>
                        <small>{t("products.unit")}</small>
                        <input
                          type="text"
                          list="bill-unit-suggestions"
                          disabled={isLocked}
                          placeholder="PCS"
                          value={it.unit}
                          onChange={(e) => updItem(it._key, "unit", e.target.value)}
                        />
                      </label>
                      <label>
                        <small>{t("billing.rate")}</small>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          disabled={isLocked}
                          value={it.rateRupees}
                          onChange={(e) => updItem(it._key, "rateRupees", e.target.value)}
                        />
                      </label>
                      {gstApplies && (
                        <label>
                          <small>{t("billing.gst")}</small>
                          <select
                            disabled={isLocked}
                            value={it.gstPercent}
                            onChange={(e) => updItem(it._key, "gstPercent", Number(e.target.value))}
                          >
                            {[0, 5, 12, 18, 28].map((g) => (
                              <option key={g} value={g}>
                                {g}%
                              </option>
                            ))}
                          </select>
                        </label>
                      )}
                    </div>
                    {!it.productId && !isLocked && (
                      <label className="check-row-sm">
                        <input
                          type="checkbox"
                          checked={it.saveToProducts}
                          onChange={(e) => updItem(it._key, "saveToProducts", e.target.checked)}
                        />
                        <span>{t("billing.saveToProducts")}</span>
                      </label>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Step 3: Payment & Custom Key-Value Fields */}
            <div className="section-box">
              <div className="row-between">
                <b>Custom Key-Value Fields</b>
                {!isLocked && (
                  <button
                    type="button"
                    className="btn-secondary-sm"
                    onClick={() => setCustomFields([...customFields, { key: "", value: "" }])}
                  >
                    + Add
                  </button>
                )}
              </div>
              {customFields.map((cf, idx) => (
                <div key={idx} className="kv-edit-row">
                  <input
                    disabled={isLocked}
                    placeholder="Key (e.g. PO No)"
                    value={cf.key}
                    onChange={(e) => {
                      const next = [...customFields];
                      next[idx] = { ...next[idx], key: e.target.value };
                      setCustomFields(next);
                    }}
                  />
                  <input
                    disabled={isLocked}
                    placeholder="Value"
                    value={cf.value}
                    onChange={(e) => {
                      const next = [...customFields];
                      next[idx] = { ...next[idx], value: e.target.value };
                      setCustomFields(next);
                    }}
                  />
                  {!isLocked && (
                    <button
                      type="button"
                      className="btn-icon-danger"
                      onClick={() => setCustomFields(customFields.filter((_, i) => i !== idx))}
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {/* Step 4: GST Type (CGST+SGST vs IGST) + Totals & Payment */}
            {gstApplies && (
              <div className="section-box">
                <div className="row-between">
                  <b>GST Type (CGST / SGST / IGST)</b>
                  <small className="muted" style={{ margin: 0 }}>
                    {calc.intra ? "CGST + SGST active" : "IGST active"}
                  </small>
                </div>
                <div className="tax-mode-pills">
                  {[
                    { id: "auto", label: "Auto (State)" },
                    { id: "cgst_sgst", label: "CGST + SGST" },
                    { id: "igst", label: "IGST" },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={isLocked}
                      className={`pill-btn ${taxMode === opt.id ? "active" : ""}`}
                      onClick={() => setTaxMode(opt.id)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <div className="tax-rate-quick">
                  <small className="muted" style={{ margin: 0 }}>Set GST % for all items:</small>
                  <div className="status-pills">
                    {[0, 5, 12, 18, 28].map((r) => (
                      <button
                        key={r}
                        type="button"
                        disabled={isLocked}
                        className="pill-btn"
                        onClick={() => applyGstToAllItems(r)}
                      >
                        {r}%
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div className="section-box">
              <div className="row-between">
                <span>Subtotal (Taxable)</span>
                <b>{formatINR(calc.subtotal, { showDecimals: true })}</b>
              </div>
              {gstApplies && calc.taxBreakdown.cgst > 0 && (
                <>
                  <div className="row-between">
                    <span>CGST</span>
                    <span>{formatINR(calc.taxBreakdown.cgst, { showDecimals: true })}</span>
                  </div>
                  <div className="row-between">
                    <span>SGST</span>
                    <span>{formatINR(calc.taxBreakdown.sgst, { showDecimals: true })}</span>
                  </div>
                </>
              )}
              {gstApplies && calc.taxBreakdown.igst > 0 && (
                <div className="row-between">
                  <span>IGST</span>
                  <span>{formatINR(calc.taxBreakdown.igst, { showDecimals: true })}</span>
                </div>
              )}
              <div className="row-between" style={{ borderTop: "1px solid var(--border)", paddingTop: 6 }}>
                <span>{t("billing.grandTotal")}</span>
                <b className="total-big">{formatINR(calc.total, { showDecimals: true })}</b>
              </div>
              <label className="field">
                <span>{t("billing.paidNow")}</span>
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="any"
                  disabled={isLocked}
                  placeholder="0"
                  value={paidRupees}
                  onChange={(e) => setPaidRupees(e.target.value)}
                />
              </label>
              <div className="row-between">
                <span>{t("billing.balance")}</span>
                <b>{formatINR(Math.max(0, calc.total - toPaise(paidRupees || 0)), { showDecimals: true })}</b>
              </div>
            </div>

            <div className="action-bar">
              {!isLocked && (
                <button
                  type="button"
                  className="btn-primary-lg"
                  disabled={saving}
                  onClick={() => handleSave(false)}
                >
                  {saving ? t("common.loading") : t("billing.saveBill")}
                </button>
              )}
              {editingInvoice && !editingInvoice.cancelledAt && (
                <button type="button" className="btn-danger-sm" onClick={handleCancelInvoice}>
                  <XCircle size={16} /> Cancel Bill
                </button>
              )}
              <button
                type="button"
                className="btn-secondary-lg"
                onClick={() =>
                  downloadDocumentPdf(
                    previewRef.current,
                    `${previewInvoiceObj.invoiceNumber}.pdf`
                  )
                }
              >
                <Download size={18} /> {t("billing.downloadPdf")}
              </button>
              <button
                type="button"
                className="btn-secondary-lg"
                onClick={() =>
                  shareDocumentPdf(
                    previewRef.current,
                    `${previewInvoiceObj.invoiceNumber}.pdf`,
                    `${shop?.name || "Bill"} - ${previewInvoiceObj.invoiceNumber}`
                  ).catch((e) => setErr(e.message))
                }
              >
                <Share2 size={18} /> Share PDF
              </button>
              <button type="button" className="btn-ghost-sm" onClick={() => window.print()}>
                <Printer size={18} /> {t("billing.print")}
              </button>
            </div>
          </div>

          <div className="billing-preview" ref={previewRef}>
            <div className="mobile-preview-actions">
              <button
                type="button"
                className="btn-primary-sm"
                onClick={() =>
                  shareDocumentPdf(
                    previewRef.current,
                    `${previewInvoiceObj.invoiceNumber}.pdf`,
                    `${shop?.name || "Bill"} - ${previewInvoiceObj.invoiceNumber}`
                  ).catch((e) => setErr(e.message))
                }
              >
                <Share2 size={16} /> Share PDF
              </button>
              <button
                type="button"
                className="btn-secondary-sm"
                onClick={() =>
                  downloadDocumentPdf(
                    previewRef.current,
                    `${previewInvoiceObj.invoiceNumber}.pdf`
                  )
                }
              >
                <Download size={16} /> PDF
              </button>
              <button type="button" className="btn-ghost-sm" onClick={() => window.print()}>
                <Printer size={16} /> Print
              </button>
            </div>
            <ScaledPreviewFrame baseWidth={700}>
              {defaultTemplate?.mode === "overlay" ? (
                <OverlayBillPreview
                  shop={shop}
                  overlayConfig={defaultTemplate.overlayConfig}
                  invoice={previewInvoiceObj}
                  calc={calc}
                />
              ) : (
                <BillPreview shop={shop} invoice={previewInvoiceObj} calc={calc} />
              )}
            </ScaledPreviewFrame>
          </div>
        </div>
        </>
      ) : (
        <BillsListPanel
          userRole={userRole}
          onSelectInvoice={loadInvoice}
          onReloadParent={onReloadAll}
        />
      )}
    </div>
  );
}
