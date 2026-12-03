import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import BillPreview from "../src/components/BillPreview.jsx";
import { downloadDocumentPdf } from "../src/pdfExport.js";

vi.mock("html2canvas", () => ({
  default: vi.fn(async () => ({
    width: 595,
    height: 842,
    toDataURL: () => "data:image/jpeg;base64,AAAA",
  })),
}));

const saveMock = vi.fn();
vi.mock("jspdf", () => ({
  jsPDF: vi.fn().mockImplementation(() => ({
    internal: { pageSize: { getWidth: () => 210, getHeight: () => 297 } },
    addPage: vi.fn(),
    addImage: vi.fn(),
    save: saveMock,
  })),
}));

describe("Hindi bill rendering with Devanagari in preview and PDF", () => {
  it("renders Devanagari shop, item, and total-in-words and exports PDF from .pdf-page", async () => {
    const shop = {
      name: "शर्मा किराना स्टोर",
      address: "मेन मार्केट, जयपुर",
      gstEnabled: false,
      billSettings: {
        preset: "simple_shop",
        printLanguage: "hi",
        paperSize: "A4",
        columns: { hsn: false, discount: false, gst: false, unit: true },
      },
    };
    const invoice = {
      invoiceNumber: "BILL-0007",
      date: "2026-12-03",
      type: "simple_bill",
      customerSnapshot: { name: "रमेश कुमार", phone: "9876543210" },
      paid: 0,
    };
    const calc = {
      items: [
        { name: "Toor Dal", nameHindi: "तूर दाल", qty: 2, unit: "Kg", rate: 14500, total: 29000 },
      ],
      subtotal: 29000,
      taxBreakdown: { cgst: 0, sgst: 0, igst: 0, totalTax: 0 },
      total: 29000,
    };

    const { container } = render(<BillPreview shop={shop} invoice={invoice} calc={calc} />);

    expect(screen.getByText("शर्मा किराना स्टोर")).toBeTruthy();
    expect(screen.getByText("तूर दाल")).toBeTruthy();
    expect(screen.getByText(/रुपये मात्र/)).toBeTruthy();
    expect(container.querySelector(".pdf-page")).toBeTruthy();

    await downloadDocumentPdf(container, "Hindi_Bill.pdf");
    expect(saveMock).toHaveBeenCalledWith("Hindi_Bill.pdf");
  });
});
