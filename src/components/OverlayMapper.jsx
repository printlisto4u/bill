import { useRef, useState } from "react";
import { resolveAssetUrl } from "../api.js";

/**
 * Simple drag-and-drop & resize field mapper for Mode A (Overlay Template).
 * Saves all coordinates as percentages (0-100%) of the page container.
 */
export default function OverlayMapper({ overlayConfig, onChange }) {
  const containerRef = useRef(null);
  const [selectedKey, setSelectedKey] = useState(overlayConfig?.fields?.[0]?.key || "");
  const [dragState, setDragState] = useState(null); // { key, mode: 'move'|'resize', startX, startY, orig }

  const fields = overlayConfig?.fields || [];
  const bgUrl = overlayConfig?.backgroundUrl ? resolveAssetUrl(overlayConfig.backgroundUrl) : "";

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
        wPct: Math.max(6, Math.min(96 - f.xPct, Math.round((dragState.orig.wPct + dxPct) * 10) / 10)),
        hPct: Math.max(3, Math.min(96 - f.yPct, Math.round((dragState.orig.hPct + dyPct) * 10) / 10)),
      };
    });
    onChange({ ...overlayConfig, fields: nextFields });
  };

  const stopDrag = () => setDragState(null);

  return (
    <div className="stack-md">
      <div className="muted">
        Drag boxes to match your bill fields. Drag the bottom-right corner to resize.
      </div>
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
        {fields.map((f) => (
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
