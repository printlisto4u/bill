const RAW_ORIGIN = (import.meta.env.VITE_API_URL || "").trim().replace(/\/+$/, "");
export const API_ORIGIN = RAW_ORIGIN;
const API_BASE = `${RAW_ORIGIN}/api`;

const TOKEN_KEY = "dukaanbill_tokens";

export function getTokens() {
  try {
    return JSON.parse(localStorage.getItem(TOKEN_KEY) || "null");
  } catch {
    return null;
  }
}

export function setTokens(tokens) {
  if (!tokens) {
    localStorage.removeItem(TOKEN_KEY);
  } else {
    localStorage.setItem(TOKEN_KEY, JSON.stringify(tokens));
  }
}

export function resolveAssetUrl(url) {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("data:")) {
    return url;
  }
  return `${API_ORIGIN}${url}`;
}

async function rawFetch(path, options = {}) {
  const tokens = getTokens();
  const isFormData = options.body instanceof FormData;
  const headers = {
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    ...(tokens?.accessToken ? { Authorization: `Bearer ${tokens.accessToken}` } : {}),
    ...(options.headers || {}),
  };
  return fetch(`${API_BASE}${path}`, { ...options, headers });
}

async function req(path, options = {}) {
  let res = await rawFetch(path, options);

  if (res.status === 401 && getTokens()?.refreshToken && !options._retried) {
    const refreshRes = await fetch(`${API_BASE}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: getTokens().refreshToken }),
    });
    if (refreshRes.ok) {
      const nextTokens = await refreshRes.json();
      setTokens(nextTokens);
      res = await rawFetch(path, { ...options, _retried: true });
    } else {
      setTokens(null);
    }
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  // Auth
  login: (payload) => req("/auth/login", { method: "POST", body: JSON.stringify(payload) }),
  logout: () => req("/auth/logout", { method: "POST" }),
  me: () => req("/auth/me"),
  updateLanguage: (language) =>
    req("/auth/language", { method: "PATCH", body: JSON.stringify({ language }) }),

  // Shop
  getShop: () => req("/shop"),
  updateShop: (payload) => req("/shop", { method: "PUT", body: JSON.stringify(payload) }),
  updateBillSettings: (billSettings, onboardingCompleted) =>
    req("/shop/bill-settings", {
      method: "PUT",
      body: JSON.stringify({ billSettings, onboardingCompleted }),
    }),
  uploadAsset: (file) => {
    const fd = new FormData();
    fd.append("file", file);
    return req("/shop/upload", { method: "POST", body: fd });
  },
  seedGlamSugga: () => req("/shop/seed-glam-sugga", { method: "POST" }),

  // Customers
  listCustomers: (q = "") => req(`/customers${q ? `?q=${encodeURIComponent(q)}` : ""}`),
  listCustomersPaged: (params = {}) => {
    const qs = new URLSearchParams({ paginated: "true", ...params }).toString();
    return req(`/customers?${qs}`);
  },
  createCustomer: (payload) => req("/customers", { method: "POST", body: JSON.stringify(payload) }),
  updateCustomer: (id, payload) =>
    req(`/customers/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  deleteCustomer: (id) => req(`/customers/${id}`, { method: "DELETE" }),
  bulkDeleteCustomers: (ids) =>
    req("/customers/bulk-delete", { method: "POST", body: JSON.stringify({ ids }) }),

  // Products
  listProducts: (q = "") => req(`/products${q ? `?q=${encodeURIComponent(q)}` : ""}`),
  listProductsPaged: (params = {}) => {
    const qs = new URLSearchParams({ paginated: "true", ...params }).toString();
    return req(`/products?${qs}`);
  },
  createProduct: (payload) => req("/products", { method: "POST", body: JSON.stringify(payload) }),
  updateProduct: (id, payload) =>
    req(`/products/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  deleteProduct: (id) => req(`/products/${id}`, { method: "DELETE" }),
  bulkDeleteProducts: (ids) =>
    req("/products/bulk-delete", { method: "POST", body: JSON.stringify({ ids }) }),
  importProductsFile: (file) => {
    const fd = new FormData();
    fd.append("file", file);
    return req("/products/import", { method: "POST", body: fd });
  },
  sampleCsvUrl: `${API_BASE}/products/sample-csv`,

  // Invoices
  listInvoices: () => req("/invoices"),
  listInvoicesPaged: (params = {}) => {
    const clean = { paginated: "true" };
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null && v !== "") clean[k] = String(v);
    }
    return req(`/invoices?${new URLSearchParams(clean).toString()}`);
  },
  getInvoice: (id) => req(`/invoices/${id}`),
  createInvoice: (payload) => req("/invoices", { method: "POST", body: JSON.stringify(payload) }),
  updateInvoice: (id, payload) =>
    req(`/invoices/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  finalizeInvoice: (id) => req(`/invoices/${id}/finalize`, { method: "POST" }),
  cancelInvoice: (id) => req(`/invoices/${id}/cancel`, { method: "POST" }),
  deleteInvoice: (id) => req(`/invoices/${id}`, { method: "DELETE" }),
  bulkDeleteInvoices: (ids) =>
    req("/invoices/bulk-delete", { method: "POST", body: JSON.stringify({ ids }) }),

  // Copy My Bill / Templates
  uploadTemplateFiles: (files) => {
    const fd = new FormData();
    const list = Array.isArray(files) ? files : [files];
    list.forEach((f) => fd.append("files", f));
    return req("/templates/upload", { method: "POST", body: fd });
  },
  analyzeTemplateUpload: (uploadId, mode) =>
    req(`/templates/${uploadId}/analyze`, {
      method: "POST",
      body: JSON.stringify({ mode }),
    }),
  getTemplateUploadStatus: (uploadId) => req(`/templates/${uploadId}/status`),
  listTemplates: () => req("/templates"),
  createTemplate: (payload) => req("/templates", { method: "POST", body: JSON.stringify(payload) }),
  updateTemplate: (id, payload) =>
    req(`/templates/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
  setDefaultTemplate: (id) => req(`/templates/${id}/set-default`, { method: "POST" }),
  duplicateTemplate: (id) => req(`/templates/${id}/duplicate`, { method: "POST" }),
  deleteTemplate: (id) => req(`/templates/${id}`, { method: "DELETE" }),
  deleteOriginalUpload: (uploadId) =>
    req(`/templates/uploads/${uploadId}`, { method: "DELETE" }),
};
