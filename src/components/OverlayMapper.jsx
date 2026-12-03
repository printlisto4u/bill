import { useRef, useState } from "react";
import { resolveAssetUrl } from "../api.js";

/**
 * Drag-and-drop & resize field mapper for Mode A (Overlay Template).
 * Supports multi-page PDFs, whiteout masking (to hide old customer/product/logo data),
 * and adding extra whiteout cover boxes.
 */
export default function OverlayMapper({ overlayConfig, onChange }) {
  const containerRef = useRef(null);
  const [activePage, setActivePage] = useState(0);
  const [selectedKey, setSelectedKey] = useState(overlayConfig?.fields?.[0]?.key || "");
  const [dragState, setDragState] = useState(null);

  const pages = overlayConfig?.pages?.length
    ? overlayConfig.pages
    : [{ pageIndex: 0, backgroundUrl: overlayConfig?.backgroundUrl || "" }];

  const currentPageObj = pages[activePage] || pages[0];
  const bgUrl = currentPageObj?.backgroundUrl ? resolveAssetUrl(currentPageObj.backgroundUrl) : "";

  const fields = overlayConfig?.fields || [];
  const pageFields = fields.filter((f) => (f.pageIndex ?? 0) === activePage);
  const selectedField = fields.find((f) => f.key === selectedKey) || null;

  const startDrag = (e, field, mode) => {
    e.stopPropagation();
    e.preventDefault();
    setSelectedKey(field.key);
    setDragState({
      key: field.key,
      mode,
      startX: e.clientX,
      startY: e.clientY,
      orig: { ...field },
    });
  };

  const onPointerMove = (e) => {
    if (!dragState || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const dxPct = ((e.clientX - dragState.startX) / rect.width) * 100;
    const dyPct = ((e.clientY - dragState.startY) / rect.height) * 100;

    const nextFields = fields.map((f) => {
      if (f.key !== dragState.key) return f;
      if (dragState.mode === "move") {
        return {
          ...f,
          xPct: Math.max(0, Math.min(95, Math.round((dragState.orig.xPct + dxPct) * 10) / 10)),
          yPct: Math.max(0, Math.min(95, Math.round((dragState.orig.yPct + dyPct) * 10) / 10)),
        };
      }
      return {
        ...f,
        wPct: Math.max(4, Math.min(98 - f.xPct, Math.round((dragState.orig.wPct + dxPct) * 10) / 10)),
        hPct: Math.max(2, Math.min(98 - f.yPct, Math.round((dragState.orig.hPct + dyPct) * 10) / 10)),
      };
    });
    onChange({ ...overlayConfig, fields: nextFields });
  };

  const stopDrag = () => setDragState(null);

  const addWhiteoutBox = () => {
    const key = `cover_${Date.now().toString(36)}`;
    const next = [
      ...fields,
      {
        key,
        label: "Whiteout Cover",
        pageIndex: activePage,
        xPct: 10,
        yPct: 15,
        wPct: 35,
        hPct: 8,
        fontSize: 11,
        align: "left",
        maskBg: true,
      },
    ];
    onChange({ ...overlayConfig, fields: next });
    setSelectedKey(key);
  };

  const toggleMask = (key) => {
    const next = fields.map((f) =>
      f.key === key ? { ...f, maskBg: f.maskBg === false } : f
    );
    onChange({ ...overlayConfig, fields: next });
  };

  const moveFieldToPage = (key, targetPage) => {
    const next = fields.map((f) => (f.key === key ? { ...f, pageIndex: targetPage } : f));
    onChange({ ...overlayConfig, fields: next });
  };

  const removeField = (key) => {
    onChange({ ...overlayConfig, fields: fields.filter((f) => f.key !== key) });
    setSelectedKey("");
  };

  return (
    <div className="stack-md">
      {pages.length > 1 && (
        <div className="row-gap" style={{ flexWrap: "wrap" }}>
          {pages.map((p, idx) => (
            <button
              key={idx}
              type="button"
              className={`pill-btn ${activePage === idx ? "active" : ""}`}
              onClick={() => setActivePage(idx)}
            >
              Page {idx + 1}
            </button>
          ))}
        </div>
      )}

      <div className="row-between" style={{ flexWrap: "wrap" }}>
        <div className="muted">
          Drag boxes over old text to cover &amp; replace with live data.
        </div>
        <button type="button" className="btn-secondary-sm" onClick={addWhiteoutBox}>
          + Whiteout Cover Box
        </button>
      </div>

      {selectedField && (
        <div className="bulk-bar" style={{ flexWrap: "wrap", gap: 8 }}>
          <b>{selectedField.label || selectedField.key}</b>
          <label className="check-row-sm">
            <input
              type="checkbox"
              checked={selectedField.maskBg !== false}
              onChange={() => toggleMask(selectedField.key)}
            />
            <span>Cover old text (Whiteout)</span>
          </label>
          {pages.length > 1 && (
            <select
              className="filter-select"
              value={selectedField.pageIndex ?? 0}
              onChange={(e) => moveFieldToPage(selectedField.key, Number(e.target.value))}
            >
              {pages.map((_, idx) => (
                <option key={idx} value={idx}>
                  On Page {idx + 1}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            className="btn-danger-sm"
            onClick={() => removeField(selectedField.key)}
          >
            Hide Box
          </button>
        </div>
      )}

      <div
        ref={containerRef}
        className="overlay-mapper-canvas"
        style={{
          backgroundImage: bgUrl ? `url("${bgUrl}")` : "none",
          backgroundSize: "100% 100%",
        }}
        onPointerMove={onPointerMove}
        onPointerUp={stopDrag}
        onPointerLeave={stopDrag}
      >
        {pageFields.map((f) => (
          <div
            key={f.key}
            className={`mapper-box ${selectedKey === f.key ? "selected" : ""}`}
            style={{
              left: `${f.xPct}%`,
              top: `${f.yPct}%`,
              width: `${f.wPct}%`,
              height: `${f.hPct}%`,
            }}
            onPointerDown={(e) => startDrag(e, f, "move")}
          >
            <span className="mapper-lbl">{f.label || f.key}</span>
            <div
              className="mapper-resize"
              onPointerDown={(e) => startDrag(e, f, "resize")}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
