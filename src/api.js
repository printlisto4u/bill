const DEFAULT_API_ORIGIN = "https://bill-backend-three.vercel.app";
const RAW_BASE = (import.meta.env.VITE_API_URL || DEFAULT_API_ORIGIN).trim().replace(/\/+$/, "");
const API_BASE = `${RAW_BASE}/api`;

async function req(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  health: () => req("/health"),
  seed: (force = false) => req(`/seed${force ? "?force=true" : ""}`, { method: "POST" }),

  // Companies
  listCompanies: () => req("/companies"),
  getCompany: (id) => req(`/companies/${id}`),
  createCompany: (payload) =>
    req("/companies", { method: "POST", body: JSON.stringify(payload) }),
  updateCompany: (id, payload) =>
    req(`/companies/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  deleteCompany: (id) => req(`/companies/${id}`, { method: "DELETE" }),
  resetCompanySeed: (id) => req(`/companies/${id}/reset-seed`, { method: "POST" }),

  // Products
  listProducts: (companyId) => req(`/companies/${companyId}/products`),
  createProduct: (companyId, payload) =>
    req(`/companies/${companyId}/products`, { method: "POST", body: JSON.stringify(payload) }),
  replaceProducts: (companyId, products) =>
    req(`/companies/${companyId}/products/replace`, {
      method: "PUT",
      body: JSON.stringify(products),
    }),
  updateProduct: (id, payload) =>
    req(`/products/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  deleteProduct: (id) => req(`/products/${id}`, { method: "DELETE" }),

  // Invoices / POs
  listInvoices: (companyId) => req(`/companies/${companyId}/invoices`),
  getInvoice: (id) => req(`/invoices/${id}`),
  createInvoice: (companyId, payload) =>
    req(`/companies/${companyId}/invoices`, { method: "POST", body: JSON.stringify(payload) }),
  updateInvoice: (id, payload) =>
    req(`/invoices/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  deleteInvoice: (id) => req(`/invoices/${id}`, { method: "DELETE" }),
};
