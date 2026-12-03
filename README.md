# Bill SaaS Frontend (`gst-invoice-frontend`)

React + Vite frontend for creating, previewing, and exporting GST Invoices and Purchase Orders as A4 PDFs.

## Tech Stack

- **Framework:** React 18 (`react`, `react-dom`)
- **Build Tool:** Vite 5 (`@vitejs/plugin-react`)
- **PDF Export:** `html2canvas` + `jspdf`

## Project Structure

```text
bill/
├── index.html
├── package.json
├── vite.config.js
├── vercel.json
├── .env.example
├── public/                     # Static logos & sample PO assets
└── src/
    ├── main.jsx                # React entry point
    ├── App.jsx                 # Main app state, company hydration, tab navigation
    ├── api.js                  # REST API client for bill_backend
    ├── pdfExport.js            # A4 PDF generation from .pdf-page elements
    ├── data.js                 # Template/default data helpers
    ├── utils.js                # Formatting, currency, and calculation utilities
    ├── style.css               # Application and print/PDF styles
    └── components/
        ├── BillingTab.jsx      # PO & Billing editor + saved bills list
        ├── ProductsTab.jsx     # Per-company product catalog manager
        ├── CompanyTab.jsx      # Company profile, branding, bank & signatories editor
        ├── GlamSuggaPreview.jsx# Branded PO preview (glam_po template)
        ├── InvoicePreview.jsx  # Detailed 4-page PO preview (detailed_4page_po template)
        └── NewCompanyModal.jsx # Modal to create a new company
```

## Setup & Scripts

```powershell
npm install
copy .env.example .env
```

Available npm scripts:

| Script | Command | Description |
| :--- | :--- | :--- |
| `npm run dev` | `vite` | Start Vite dev server on port `5173` |
| `npm run build` | `vite build` | Build production bundle into `dist/` |
| `npm run preview` | `vite preview` | Preview the production build locally |

## Environment Variables

Configured in `.env` (see `.env.example`):

| Variable | Default | Description |
| :--- | :--- | :--- |
| `VITE_API_URL` | `https://bill-backend-three.vercel.app` | Base URL of the backend API (without trailing `/api`) |

For local backend development, set:

```env
VITE_API_URL=http://localhost:5001
```

## PDF Export

`src/pdfExport.js` exports `downloadDocumentPdf(containerEl, fileName)` which:
- Finds all `.pdf-page` DOM nodes inside `containerEl`
- Renders each page to a canvas using `html2canvas` (`scale: 2.2`, white background)
- Places each rendered page onto an A4 portrait `jsPDF` document (`210mm x 297mm` with `5mm` margins) and triggers download.

## Deployment (Vercel)

`vercel.json` builds with `npm run build`, outputs to `dist/`, and rewrites all routes to `/index.html` for SPA routing.
