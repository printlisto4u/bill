import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Search, Trash2, FilterX } from "lucide-react";
import { api } from "../api.js";
import { fmtDateIN, formatINR } from "../utils/money.js";
import PaginationBar from "./PaginationBar.jsx";

const STATUSES = ["all", "paid", "partial", "pending", "overdue", "cancelled"];

export default function BillsListPanel({ userRole, onSelectInvoice, onReloadParent }) {
  const { t } = useTranslation();
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [loading, setLoading] = useState(false);

  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [type, setType] = useState("all");
  const [month, setMonth] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [selectedIds, setSelectedIds] = useState([]);
  const [err, setErr] = useState("");

  const fetchBills = useCallback(async () => {
    setLoading(true);
    setErr("");
    try {
      const res = await api.listInvoicesPaged({
        q: q.trim(),
        status,
        type,
        month,
        from,
        to,
        page,
        limit,
      });
      setItems(res.items || []);
      setTotal(res.total || 0);
      setTotalPages(res.totalPages || 1);
      setSelectedIds([]);
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  }, [q, status, type, month, from, to, page, limit]);

  useEffect(() => {
    fetchBills();
  }, [fetchBills]);

  const toggleSelectAll = (checked) => {
    if (!checked) {
      setSelectedIds([]);
    } else {
      setSelectedIds(
        items.filter((i) => !(i.isFinalized && i.type === "gst_invoice")).map((i) => i._id)
      );
    }
  };

  const toggleOne = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleBulkDelete = async () => {
    if (!selectedIds.length || !confirm(`Delete ${selectedIds.length} selected bills?`)) return;
    try {
      await api.bulkDeleteInvoices(selectedIds);
      await fetchBills();
      await onReloadParent?.();
    } catch (e) {
      setErr(e.message);
    }
  };

  const handleDeleteOne = async (id) => {
    if (!confirm("Delete this bill?")) return;
    try {
      await api.deleteInvoice(id);
      await fetchBills();
      await onReloadParent?.();
    } catch (e) {
      setErr(e.message);
    }
  };

  const clearFilters = () => {
    setQ("");
    setStatus("all");
    setType("all");
    setMonth("");
    setFrom("");
    setTo("");
    setPage(1);
  };

  const sumTotal = items.reduce((s, i) => s + (i.total || 0), 0);
  const sumPaid = items.reduce((s, i) => s + (i.paid || 0), 0);
  const sumBal = items.reduce((s, i) => s + (i.balance || 0), 0);

  return (
    <div className="stack-md">
      {/* KPI Strip */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-lbl">Bills Found</div>
          <div className="kpi-val">{total}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-lbl">Page Billed</div>
          <div className="kpi-val">{formatINR(sumTotal)}</div>
        </div>
        <div className="kpi-card kpi-good">
          <div className="kpi-lbl">Received (Jama)</div>
          <div className="kpi-val">{formatINR(sumPaid)}</div>
        </div>
        <div className="kpi-card kpi-warn">
          <div className="kpi-lbl">Pending (Baaki)</div>
          <div className="kpi-val">{formatINR(sumBal)}</div>
        </div>
      </div>

      {/* Filters Card */}
      <div className="card stack-md">
        <div className="filter-row">
          <div className="input-icon" style={{ flex: 2, minWidth: 200 }}>
            <Search size={16} />
            <input
              placeholder="Search Bill No, Customer, Phone..."
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <select
            className="filter-select"
            value={type}
            onChange={(e) => {
              setType(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All Types</option>
            <option value="simple_bill">{t("billing.types.simple_bill")}</option>
            <option value="gst_invoice">{t("billing.types.gst_invoice")}</option>
            <option value="quotation">{t("billing.types.quotation")}</option>
            <option value="purchase_order">{t("billing.types.purchase_order")}</option>
            <option value="credit_note">{t("billing.types.credit_note")}</option>
          </select>

          <input
            type="month"
            className="filter-input"
            title="Filter by Month"
            value={month}
            onChange={(e) => {
              setMonth(e.target.value);
              setFrom("");
              setTo("");
              setPage(1);
            }}
          />

          <input
            type="date"
            className="filter-input"
            title="From Date"
            value={from}
            onChange={(e) => {
              setFrom(e.target.value);
              setMonth("");
              setPage(1);
            }}
          />
          <input
            type="date"
            className="filter-input"
            title="To Date"
            value={to}
            onChange={(e) => {
              setTo(e.target.value);
              setMonth("");
              setPage(1);
            }}
          />

          <button type="button" className="btn-ghost-sm" onClick={clearFilters}>
            <FilterX size={15} /> Clear
          </button>
        </div>

        <div className="status-pills">
          {STATUSES.map((st) => (
            <button
              key={st}
              type="button"
              className={`pill-btn ${status === st ? "active" : ""}`}
              onClick={() => {
                setStatus(st);
                setPage(1);
              }}
            >
              {st.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {err && <div className="alert-error">{err}</div>}

      {/* Bulk Action Bar */}
      {userRole === "owner" && items.length > 0 && (
        <div className="bulk-bar">
          <label className="check-row-sm">
            <input
              type="checkbox"
              checked={selectedIds.length > 0 && selectedIds.length === items.filter((i) => !(i.isFinalized && i.type === "gst_invoice")).length}
              onChange={(e) => toggleSelectAll(e.target.checked)}
            />
            <span>Select All ({selectedIds.length} selected)</span>
          </label>
          {selectedIds.length > 0 && (
            <button type="button" className="btn-danger-sm" onClick={handleBulkDelete}>
              <Trash2 size={15} /> Delete Selected ({selectedIds.length})
            </button>
          )}
        </div>
      )}

      {/* List */}
      <div className="card stack-md">
        {loading ? (
          <div className="empty-state">{t("common.loading")}</div>
        ) : items.length === 0 ? (
          <div className="empty-state">{t("billing.noBills")}</div>
        ) : (
          <div className="list-cards">
            {items.map((inv) => {
              const locked = inv.isFinalized && inv.type === "gst_invoice";
              return (
                <div
                  key={inv._id}
                  className={`bill-list-row ${selectedIds.includes(inv._id) ? "selected-row" : ""}`}
                  onClick={() => onSelectInvoice(inv)}
                >
                  <div className="row-gap">
                    {userRole === "owner" && !locked && (
                      <input
                        type="checkbox"
                        className="row-check"
                        checked={selectedIds.includes(inv._id)}
                        onClick={(e) => e.stopPropagation()}
                        onChange={() => toggleOne(inv._id)}
                      />
                    )}
                    <div>
                      <div className="row-gap">
                        <b>{inv.invoiceNumber}</b>
                        <span className={`badge badge-${inv.status}`}>{inv.status}</span>
                        <span className="type-chip">{inv.type.replace("_", " ")}</span>
                      </div>
                      <div className="muted">
                        {inv.customerSnapshot?.name || "Walk-in"}
                        {inv.customerSnapshot?.phone ? ` (${inv.customerSnapshot.phone})` : ""} •{" "}
                        {fmtDateIN(inv.date)}
                      </div>
                    </div>
                  </div>
                  <div className="row-gap">
                    <div style={{ textAlign: "right" }}>
                      <b>{formatINR(inv.total)}</b>
                      {inv.balance > 0 && (
                        <div className="muted">Baaki: {formatINR(inv.balance)}</div>
                      )}
                    </div>
                    {userRole === "owner" && !locked && (
                      <button
                        type="button"
                        className="btn-icon-danger"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteOne(inv._id);
                        }}
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <PaginationBar
          page={page}
          totalPages={totalPages}
          total={total}
          limit={limit}
          onPageChange={setPage}
          onLimitChange={(l) => {
            setLimit(l);
            setPage(1);
          }}
        />
      </div>
    </div>
  );
}
