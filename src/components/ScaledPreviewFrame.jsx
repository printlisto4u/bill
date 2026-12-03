import { useEffect, useRef, useState } from "react";

/**
 * Scales an A4/A5 bill sheet down smoothly to fit mobile screens (< baseWidth)
 * with zero horizontal clipping or awkward scroll, while keeping full-size DOM
 * intact for crisp PDF downloads and print output.
 */
export default function ScaledPreviewFrame({ children, baseWidth = 680 }) {
  const outerRef = useRef(null);
  const innerRef = useRef(null);
  const [scale, setScale] = useState(1);
  const [innerHeight, setInnerHeight] = useState(null);

  useEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;

    const recalc = () => {
      const rectW = outer.getBoundingClientRect().width;
      const availW = Math.min(rectW || window.innerWidth - 16, window.innerWidth - 16);
      if (!availW || availW <= 0) return;
      const nextScale = availW < baseWidth ? Math.max(0.35, availW / baseWidth) : 1;
      setScale(nextScale);
      const rawH = inner.scrollHeight;
      setInnerHeight(nextScale < 1 ? Math.ceil(rawH * nextScale) + 4 : null);
    };

    recalc();
    const rafId = requestAnimationFrame(recalc);
    const ro = new ResizeObserver(recalc);
    ro.observe(outer);
    ro.observe(inner);
    window.addEventListener("resize", recalc);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener("resize", recalc);
    };
  }, [baseWidth]);

  return (
    <div
      ref={outerRef}
      className="scaled-preview-outer"
      style={innerHeight ? { height: `${innerHeight}px` } : undefined}
    >
      <div
        ref={innerRef}
        className="scaled-preview-inner"
        style={
          scale < 1
            ? {
                width: `${baseWidth}px`,
                transform: `scale(${scale})`,
                transformOrigin: "top left",
              }
            : undefined
        }
      >
        {children}
      </div>
    </div>
  );
}
