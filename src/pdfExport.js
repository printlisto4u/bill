import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";

/**
 * Generates and downloads a crisp A4 PDF directly from all `.pdf-page` nodes
 * inside the given container element. Safely unscales mobile preview wrappers
 * during capture so exported PDFs are always full high-resolution A4.
 */
export async function downloadDocumentPdf(containerEl, fileName = "Purchase_Order.pdf") {
  if (!containerEl) throw new Error("Preview container not ready");

  // Temporarily ensure container is visible & unscaled on mobile viewports during capture
  const prevDisplay = containerEl.style.display;
  const computedDisplay = window.getComputedStyle(containerEl).display;
  const wasHidden = computedDisplay === "none";
  if (wasHidden) {
    containerEl.style.display = "block";
    containerEl.style.position = "fixed";
    containerEl.style.left = "-9999px";
    containerEl.style.top = "0";
    containerEl.style.width = "760px";
  }

  const scaledInner = containerEl.querySelector(".scaled-preview-inner");
  const prevTransform = scaledInner ? scaledInner.style.transform : "";
  const prevInnerWidth = scaledInner ? scaledInner.style.width : "";
  if (scaledInner) {
    scaledInner.style.transform = "none";
    scaledInner.style.width = "720px";
  }

  try {
    const pages = Array.from(containerEl.querySelectorAll(".pdf-page"));
    if (!pages.length) throw new Error("No PDF pages found to export");

    const pdf = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
      compress: true,
    });

    const pageWidth = pdf.internal.pageSize.getWidth(); // 210mm
    const pageHeight = pdf.internal.pageSize.getHeight(); // 297mm
    const margin = 5;
    const usableW = pageWidth - margin * 2;
    const usableH = pageHeight - margin * 2;

    for (let i = 0; i < pages.length; i++) {
      const pageNode = pages[i];
      const canvas = await html2canvas(pageNode, {
        scale: 2.2,
        useCORS: true,
        allowTaint: true,
        backgroundColor: "#ffffff",
        logging: false,
        windowWidth: Math.max(pageNode.scrollWidth, 720),
      });

      const imgData = canvas.toDataURL("image/jpeg", 0.95);
      const imgRatio = canvas.width / canvas.height;
      let renderW = usableW;
      let renderH = renderW / imgRatio;

      if (renderH > usableH) {
        renderH = usableH;
        renderW = renderH * imgRatio;
      }

      const offsetX = (pageWidth - renderW) / 2;
      const offsetY = margin;

      if (i > 0) pdf.addPage();
      pdf.addImage(imgData, "JPEG", offsetX, offsetY, renderW, renderH, undefined, "FAST");
    }

    const safeName = String(fileName || "Invoice")
      .replace(/[^a-zA-Z0-9._-]+/g, "_")
      .replace(/^_+|_+$/g, "");
    pdf.save(safeName.toLowerCase().endsWith(".pdf") ? safeName : `${safeName}.pdf`);
  } finally {
    if (scaledInner) {
      scaledInner.style.transform = prevTransform;
      scaledInner.style.width = prevInnerWidth;
    }
    if (wasHidden) {
      containerEl.style.display = prevDisplay;
      containerEl.style.position = "";
      containerEl.style.left = "";
      containerEl.style.top = "";
      containerEl.style.width = "";
    }
  }
}
