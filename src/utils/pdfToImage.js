import * as pdfjsLib from "pdfjs-dist";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

/**
 * Renders all pages (up to maxPages) of a PDF File to crisp PNG Files in the browser.
 * Ensures multi-page PDFs show every page identically on Vercel serverless & local dev.
 */
export async function pdfAllPagesToPngFiles(pdfFile, maxPages = 10) {
  const arrayBuffer = await pdfFile.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const pageCount = Math.min(pdf.numPages, maxPages);
  const baseName = (pdfFile.name || "bill").replace(/\.pdf$/i, "");
  const files = [];

  for (let p = 1; p <= pageCount; p++) {
    const page = await pdf.getPage(p);
    const viewport = page.getViewport({ scale: 1.8 });
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);

    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({ canvasContext: ctx, viewport }).promise;

    const blob = await new Promise((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error(`Failed to render PDF page ${p}`))),
        "image/png",
        0.92
      );
    });

    files.push(new File([blob], `${baseName}-page${p}.png`, { type: "image/png" }));
  }

  return files;
}
