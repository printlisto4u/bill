import { ChevronLeft, ChevronRight } from "lucide-react";

export default function PaginationBar({ page, totalPages, total, limit, onPageChange, onLimitChange }) {
  return (
    <div className="pagination-bar">
      <div className="muted">
        Total: <b>{total}</b> • Page <b>{page}</b> of <b>{totalPages}</b>
      </div>

      <div className="row-gap">
        {onLimitChange && (
          <select
            className="limit-select"
            value={limit}
            onChange={(e) => onLimitChange(Number(e.target.value))}
          >
            {[10, 20, 50, 100].map((n) => (
              <option key={n} value={n}>
                {n} / page
              </option>
            ))}
          </select>
        )}
        <button
          type="button"
          className="btn-ghost-sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft size={16} /> Prev
        </button>
        <button
          type="button"
          className="btn-ghost-sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}
