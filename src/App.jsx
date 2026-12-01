import { useCallback, useEffect, useState } from "react";
import CompanyTab from "./components/CompanyTab.jsx";
import ProductsTab from "./components/ProductsTab.jsx";
import BillingTab from "./components/BillingTab.jsx";
import NewCompanyModal from "./components/NewCompanyModal.jsx";
import { api } from "./api.js";
import { uid } from "./utils.js";

const TABS = [
  { id: "billing", label: "PO & Billing", icon: "🧾" },
  { id: "products", label: "Product Catalog", icon: "📦" },
  { id: "company", label: "Company & Design", icon: "🎨" },
];

function companyToBuyer(c) {
  return {
    name: c.name || "",
    subtitle: c.subtitle || "",
    secondaryBrand: c.secondaryBrand || "",
    secondaryTagline: c.secondaryTagline || "",
    tagline: c.tagline || "",
    addr: c.addr || "",
    shopAddr: c.shopAddr || "",
    gstin: c.gstin || "",
    pan: c.pan || "",
    state: c.state || "Bihar",
    stateCode: c.stateCode || "10",
    phone: c.phone || "",
    altPhones: c.altPhones || "",
    email: c.email || "",
    website: c.website || "",
    logo: c.logo || "",
    stampImg: c.stampImg || "",
    theme: c.theme || "#c62828",
    accent: c.accent || "#b7dde8",
  };
}

export default function App() {
  const [tab, setTab] = useState("billing");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [companies, setCompanies] = useState([]);
  const [activeCompanyId, setActiveCompanyId] = useState("");
  const [showNewModal, setShowNewModal] = useState(false);

  // Active company editable state
  const [buyer, setBuyer] = useState({});
  const [vendor, setVendor] = useState({});
  const [consignee, setConsignee] = useState({});
  const [poMeta, setPoMeta] = useState({});
  const [templateType, setTemplateType] = useState("glam_po");
  const [templateConfig, setTemplateConfig] = useState({});
  const [signatories, setSignatories] = useState([]);
  const [products, setProducts] = useState([]);
  const [bills, setBills] = useState([]);
  const [lines, setLines] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const activeCompany = companies.find((c) => c._id === activeCompanyId) || null;

  const hydrateCompanyWorkspace = useCallback(async (company) => {
    if (!company) return;
    setActiveCompanyId(company._id);
    const [prodList, invList] = await Promise.all([
      api.listProducts(company._id),
      api.listInvoices(company._id),
    ]);
    setProducts(prodList);
    setBills(invList);
    setTemplateType(company.templateType || "glam_po");
    setTemplateConfig(company.templateConfig || {});

    // Load the latest/demo invoice right into the editor so the demo is ready immediately
    if (invList.length > 0) {
      const latest =
        invList.find((inv) => inv.templateType === company.templateType) || invList[0];
      setTemplateType(latest.templateType || company.templateType || "detailed_4page_po");
      setBuyer(latest.buyer?.name ? latest.buyer : companyToBuyer(company));
      setVendor(latest.vendor || company.defaultVendor || {});
      setConsignee(latest.consignee || company.defaultConsignee || {});
      setPoMeta(latest.poMeta || company.defaultPoMeta || {});
      setSignatories(
        latest.signatories?.length ? latest.signatories : company.signatories || []
      );
      setLines(latest.lines || []);
      setEditingId(latest._id);
    } else {
      setBuyer(companyToBuyer(company));
      setVendor(company.defaultVendor || {});
      setConsignee(company.defaultConsignee || {});
      setPoMeta(company.defaultPoMeta || {});
      setSignatories(company.signatories || []);
      setLines(
        prodList.map((p) => ({
          id: uid(),
          pid: p._id,
          name: p.name,
          code: p.code || "",
          category: p.category || "ITEMS",
          categoryKey: p.categoryKey || "",
          hsn: p.hsn || "8415",
          unit: p.unit || "Nos",
          qty: p.demoQty || 1,
          rate: p.rate || 0,
          disc: 0,
          gst: p.gst ?? 18,
          taxIncl: !!p.taxIncl,
          italic: !!p.italic,
        }))
      );
      setEditingId(null);
    }
  }, []);

  const loadInitial = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      let list = await api.listCompanies();
      if (!list.length) {
        await api.seed(false);
        list = await api.listCompanies();
      }
      setCompanies(list);
      // Prefer Glam Sugga Enterprises (isDefault: true)
      const preferred =
        list.find((c) => c.slug === "glam-sugga-enterprises") ||
        list.find((c) => c.isDefault) ||
        list[0];
      if (preferred) {
        await hydrateCompanyWorkspace(preferred);
      }
    } catch (err) {
      console.error(err);
      setError(err.message || "Could not connect to backend API");
    } finally {
      setLoading(false);
    }
  }, [hydrateCompanyWorkspace]);

  useEffect(() => {
    loadInitial();
  }, [loadInitial]);

  useEffect(() => {
    document.documentElement.style.setProperty("--primary", buyer.theme || "#c62828");
    document.documentElement.style.setProperty("--accent", buyer.accent || "#b7dde8");
  }, [buyer.theme, buyer.accent]);

  const handleSwitchCompany = async (companyId) => {
    const target = companies.find((c) => c._id === companyId);
    if (!target) return;
    setLoading(true);
    try {
      await hydrateCompanyWorkspace(target);
      setSidebarOpen(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateCompany = async (payload) => {
    const created = await api.createCompany(payload);
    const updatedList = [...companies, created];
    setCompanies(updatedList);
    await hydrateCompanyWorkspace(created);
    setTab("billing");
  };

  const handleSaveCompany = async () => {
    if (!activeCompanyId) return;
    const updated = await api.updateCompany(activeCompanyId, {
      ...buyer,
      templateType,
      templateConfig,
      defaultVendor: vendor,
      defaultConsignee: consignee,
      defaultPoMeta: poMeta,
      signatories,
    });
    setCompanies(companies.map((c) => (c._id === updated._id ? updated : c)));
  };

  const handleResetSeed = async () => {
    if (!activeCompanyId) return;
    if (!confirm(`Reset "${activeCompany?.name}" back to the exact original seed PDF & catalog?`)) {
      return;
    }
    setLoading(true);
    try {
      const res = await api.resetCompanySeed(activeCompanyId);
      const updatedList = await api.listCompanies();
      setCompanies(updatedList);
      await hydrateCompanyWorkspace(res.company);
    } catch (err) {
      alert(err.message || "Reset failed");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteCompany = async () => {
    if (!activeCompanyId || companies.length <= 1) return;
    if (
      !confirm(
        `Delete company "${activeCompany?.name}" and ALL its products & invoices permanently?`
      )
    ) {
      return;
    }
    await api.deleteCompany(activeCompanyId);
    const remaining = companies.filter((c) => c._id !== activeCompanyId);
    setCompanies(remaining);
    if (remaining[0]) {
      await hydrateCompanyWorkspace(remaining[0]);
    }
  };

  // Product CRUD
  const handleCreateProduct = async (payload) => {
    const created = await api.createProduct(activeCompanyId, payload);
    setProducts([...products, created]);
  };

  const handleUpdateProduct = async (id, payload) => {
    const updated = await api.updateProduct(id, payload);
    setProducts(products.map((p) => (p._id === id ? updated : p)));
  };

  const handleDeleteProduct = async (id) => {
    await api.deleteProduct(id);
    setProducts(products.filter((p) => p._id !== id));
  };

  const handleBulkAddProducts = async (list) => {
    const created = await api.createProduct(activeCompanyId, list);
    setProducts([...products, ...created]);
  };

  const handleReplaceProducts = async (list) => {
    const replaced = await api.replaceProducts(activeCompanyId, list);
    setProducts(replaced);
  };

  // Invoice CRUD
  const handleSaveInvoice = async (payload) => {
    if (editingId) {
      const updated = await api.updateInvoice(editingId, payload);
      setBills(bills.map((b) => (b._id === editingId ? updated : b)));
      return updated;
    } else {
      const created = await api.createInvoice(activeCompanyId, payload);
      setBills([created, ...bills]);
      setEditingId(created._id);
      return created;
    }
  };

  const handleDeleteInvoice = async (id) => {
    await api.deleteInvoice(id);
    setBills(bills.filter((b) => b._id !== id));
    if (editingId === id) setEditingId(null);
  };

  const handleNewInvoice = () => {
    if (!activeCompany) return;
    setEditingId(null);
    setBuyer(companyToBuyer(activeCompany));
    setVendor(activeCompany.defaultVendor || {});
    setConsignee(activeCompany.defaultConsignee || {});
    const today = new Date();
    const dStr = today.toLocaleDateString("en-GB").replace(/\//g, "-");
    const tStr = today.toTimeString().slice(0, 5);
    setPoMeta({
      ...(activeCompany.defaultPoMeta || {}),
      poDate: today.toISOString().slice(0, 10),
      printedAt: `Printed on ${dStr} at ${tStr}`,
    });
    setLines(
      products.map((p) => ({
        id: uid(),
        pid: p._id,
        name: p.name,
        code: p.code || "",
        category: p.category || "ITEMS",
        categoryKey: p.categoryKey || "",
        hsn: p.hsn || "8415",
        unit: p.unit || "Nos",
        qty: p.demoQty || 1,
        rate: p.rate || 0,
        disc: 0,
        gst: p.gst ?? 18,
        taxIncl: !!p.taxIncl,
        italic: !!p.italic,
      }))
    );
  };

  if (loading && !activeCompany) {
    return (
      <div className="loading-screen">
        <div className="loading-card">
          <h2>Connecting to Bill SaaS (MongoDB)...</h2>
          <p>Loading company workspaces, product catalog, and invoice templates.</p>
        </div>
      </div>
    );
  }

  if (error && !activeCompany) {
    return (
      <div className="loading-screen">
        <div className="loading-card">
          <h2 style={{ color: "#dc2626" }}>Backend Connection Error</h2>
          <p>{error}</p>
          <button className="btn primary" onClick={loadInitial}>
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="shell">
      <button
        className="burger no-print"
        onClick={() => setSidebarOpen(!sidebarOpen)}
        title="Toggle Menu"
      >
        ☰
      </button>

      {/* Sidebar */}
      <aside className={"sidebar no-print" + (sidebarOpen ? " open" : "")}>
        <div className="side-brand">
          {buyer.logo ? (
            <img src={buyer.logo} alt="Logo" />
          ) : (
            <div className="side-brand-icon">🏢</div>
          )}
          <div>
            <b>{buyer.name || "Bill SaaS"}</b>
            <small>
              {templateType === "glam_po" ? "1-Page BOQ Format" : "4-Page PO Format"}
            </small>
          </div>
        </div>

        {/* Multi-Company Switcher */}
        <div className="company-switcher">
          <div className="switcher-label">ACTIVE COMPANY</div>
          <select
            value={activeCompanyId}
            onChange={(e) => handleSwitchCompany(e.target.value)}
            className="switcher-select"
          >
            {companies.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>
          <button
            className="btn sm full switcher-add-btn"
            onClick={() => setShowNewModal(true)}
          >
            + Add New Company
          </button>
        </div>

        <nav>
          {TABS.map((t) => (
            <button
              key={t.id}
              className={tab === t.id ? "on" : ""}
              onClick={() => {
                setTab(t.id);
                setSidebarOpen(false);
              }}
            >
              <span>{t.icon}</span>
              {t.label}
              {t.id === "products" && <em>{products.length}</em>}
              {t.id === "billing" && <em>{bills.length}</em>}
            </button>
          ))}
        </nav>

        {activeCompany?.seedKey && (
          <div style={{ padding: "10px 4px" }}>
            <button
              className="btn ghost sm full"
              style={{
                background: "rgba(255,255,255,0.08)",
                color: "#e2e8f0",
                borderColor: "#334155",
                width: "100%",
                fontSize: 11,
              }}
              onClick={handleResetSeed}
            >
              ↺ Reset to Original PDF
            </button>
          </div>
        )}

        <p className="side-foot">
          Connected to MongoDB (<b style={{ color: "#e2e8f0" }}>bill_saas</b>) • Multi-Company Invoice SaaS
        </p>
      </aside>

      {/* Main Content Area */}
      <div className="content">
        {tab === "company" && (
          <CompanyTab
            company={activeCompany}
            buyer={buyer}
            setBuyer={setBuyer}
            vendor={vendor}
            setVendor={setVendor}
            signatories={signatories}
            setSignatories={setSignatories}
            templateType={templateType}
            setTemplateType={setTemplateType}
            templateConfig={templateConfig}
            setTemplateConfig={setTemplateConfig}
            onSaveCompany={handleSaveCompany}
            onReset={handleResetSeed}
            onDeleteCompany={handleDeleteCompany}
            canDelete={companies.length > 1}
          />
        )}

        {tab === "products" && (
          <ProductsTab
            companyName={buyer.name}
            products={products}
            onCreateProduct={handleCreateProduct}
            onUpdateProduct={handleUpdateProduct}
            onDeleteProduct={handleDeleteProduct}
            onBulkAddProducts={handleBulkAddProducts}
            onReplaceProducts={handleReplaceProducts}
            onReset={handleResetSeed}
            canReset={!!activeCompany?.seedKey}
          />
        )}

        {tab === "billing" && (
          <BillingTab
            company={activeCompany}
            templateType={templateType}
            setTemplateType={setTemplateType}
            templateConfig={templateConfig}
            buyer={buyer}
            setBuyer={setBuyer}
            vendor={vendor}
            setVendor={setVendor}
            consignee={consignee}
            setConsignee={setConsignee}
            poMeta={poMeta}
            setPoMeta={setPoMeta}
            products={products}
            lines={lines}
            setLines={setLines}
            signatories={signatories}
            setSignatories={setSignatories}
            bills={bills}
            editingId={editingId}
            setEditingId={setEditingId}
            onSaveInvoice={handleSaveInvoice}
            onDeleteInvoice={handleDeleteInvoice}
            onNewInvoice={handleNewInvoice}
          />
        )}
      </div>

      <NewCompanyModal
        open={showNewModal}
        onClose={() => setShowNewModal(false)}
        onCreate={handleCreateCompany}
      />
    </div>
  );
}
