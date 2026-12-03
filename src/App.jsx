import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Receipt, Users, Package, Settings, Globe, LogOut, Sparkles, Menu, X } from "lucide-react";
import { api, getTokens, resolveAssetUrl, setTokens } from "./api.js";
import AuthScreen from "./components/AuthScreen.jsx";
import SetupWizard from "./components/SetupWizard.jsx";
import BillingTab from "./components/BillingTab.jsx";
import CustomersTab from "./components/CustomersTab.jsx";
import ProductsTab from "./components/ProductsTab.jsx";
import ShopSettingsTab from "./components/ShopSettingsTab.jsx";
import CopyBillTab from "./components/CopyBillTab.jsx";
import InstallAppBanner from "./components/InstallAppBanner.jsx";

export default function App() {
  const { t, i18n } = useTranslation();
  const [booting, setBooting] = useState(true);
  const [user, setUser] = useState(null);
  const [shop, setShop] = useState(null);
  const [tab, setTab] = useState("billing");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [templates, setTemplates] = useState([]);

  const loadShopData = useCallback(async () => {
    const [custs, prods, invs, tpls] = await Promise.all([
      api.listCustomers(),
      api.listProducts(),
      api.listInvoices(),
      api.listTemplates(),
    ]);
    setCustomers(custs);
    setProducts(prods);
    setInvoices(invs);
    setTemplates(tpls);
  }, []);

  useEffect(() => {
    const init = async () => {
      if (!getTokens()?.accessToken) {
        setBooting(false);
        return;
      }
      try {
        const res = await api.me();
        setUser(res.user);
        setShop(res.shop);
        if (res.user?.language) {
          i18n.changeLanguage(res.user.language);
          localStorage.setItem("dukaanbill_lang", res.user.language);
        }
        await loadShopData();
      } catch {
        setTokens(null);
      } finally {
        setBooting(false);
      }
    };
    init();
  }, [i18n, loadShopData]);

  const handleAuthenticated = async ({ user: u, shop: s }) => {
    setUser(u);
    setShop(s);
    if (u?.language) {
      i18n.changeLanguage(u.language);
      localStorage.setItem("dukaanbill_lang", u.language);
    }
    await loadShopData();
  };

  const toggleLanguage = async () => {
    const next = i18n.language === "hi" ? "en" : "hi";
    i18n.changeLanguage(next);
    localStorage.setItem("dukaanbill_lang", next);
    try {
      await api.updateLanguage(next);
    } catch {
      // non-fatal
    }
  };

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch {
      // ignore
    }
    setTokens(null);
    setUser(null);
    setShop(null);
  };

  if (booting) {
    return <div className="center-screen">{t("common.loading")}</div>;
  }

  if (!user || !shop) {
    return <AuthScreen onAuthenticated={handleAuthenticated} />;
  }

  if (!shop.onboardingCompleted && user.role === "owner") {
    return (
      <SetupWizard
        shop={shop}
        onComplete={(updatedShop) => {
          setShop(updatedShop);
        }}
      />
    );
  }

  const navItems = [
    { id: "billing", label: t("nav.billing"), icon: Receipt },
    { id: "customers", label: t("nav.customers"), icon: Users },
    { id: "products", label: t("nav.products"), icon: Package },
    ...(user.role === "owner"
      ? [
          { id: "copyBill", label: t("nav.copyBill"), icon: Sparkles },
          { id: "settings", label: t("nav.settings"), icon: Settings },
        ]
      : []),
  ];

  const defaultTemplate = templates.find((tpl) => tpl.isDefault) || null;
  const shopLogoUrl = resolveAssetUrl(shop?.billSettings?.logoUrl);
  const accentColor = shop?.billSettings?.accentColor || "#0f766e";

  return (
    <div className="app-shell" style={{ "--primary": accentColor }}>
      <header className="app-header">
        <div className="header-left">
          <button
            type="button"
            className="btn-ghost-sm drawer-toggle-btn"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open menu"
          >
            <Menu size={20} />
          </button>
          <div className="shop-avatar">
            {shopLogoUrl ? (
              <img src={shopLogoUrl} alt={shop.name} />
            ) : (
              <span>{(shop.name || "S").slice(0, 1).toUpperCase()}</span>
            )}
          </div>
          <div>
            <div className="header-brand">{shop.name}</div>
            <div className="header-sub">{shop.gstEnabled && shop.gstin ? `GSTIN: ${shop.gstin}` : shop.phone}</div>
          </div>
          <span className="role-pill">{user.role}</span>
        </div>
        <div className="header-right">
          <button type="button" className="btn-ghost-sm" onClick={toggleLanguage}>
            <Globe size={16} />
            <span>{i18n.language === "hi" ? "English" : "हिंदी"}</span>
          </button>
          <button type="button" className="btn-ghost-sm" onClick={handleLogout} title={t("auth.logout")}>
            <LogOut size={16} />
          </button>
        </div>
      </header>

      <div className="app-body">
        {drawerOpen && (
          <div className="drawer-backdrop" onClick={() => setDrawerOpen(false)} />
        )}

        <aside className={`app-sidebar ${drawerOpen ? "open" : ""}`}>
          <div>
            <div className="sidebar-head">
              <span className="brand-badge">🧾 {t("appName")}</span>
              <button
                type="button"
                className="btn-ghost-sm drawer-close-btn"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close menu"
              >
                <X size={18} />
              </button>
            </div>

            <div className="sidebar-shop-card">
              <div className="shop-avatar lg">
                {shopLogoUrl ? (
                  <img src={shopLogoUrl} alt={shop.name} />
                ) : (
                  <span>{(shop.name || "S").slice(0, 1).toUpperCase()}</span>
                )}
              </div>
              <div className="sidebar-shop-info">
                <div className="sidebar-shop-name">{shop.name}</div>
                <div className="muted" style={{ margin: 0, fontSize: 11 }}>
                  {shop.gstEnabled ? "GST Registered" : "Simple Billing"}
                </div>
              </div>
            </div>

            <nav className="sidebar-nav">
              {navItems.map((n) => {
                const Icon = n.icon;
                return (
                  <button
                    key={n.id}
                    type="button"
                    className={`nav-btn ${tab === n.id ? "active" : ""}`}
                    onClick={() => {
                      setTab(n.id);
                      setDrawerOpen(false);
                    }}
                  >
                    <Icon size={18} />
                    <span>{n.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="sidebar-footer">
            <div className="muted" style={{ marginBottom: 6 }}>
              {shop.name} ({user.phone})
            </div>
            <button
              type="button"
              className="btn-ghost-sm"
              style={{ width: "100%", justifyContent: "center" }}
              onClick={handleLogout}
            >
              <LogOut size={16} />
              <span>{t("auth.logout")}</span>
            </button>
          </div>
        </aside>

        <main className="app-main">
          <InstallAppBanner />
          {tab === "billing" && (
            <BillingTab
              shop={shop}
              userRole={user.role}
              customers={customers}
              products={products}
              invoices={invoices}
              defaultTemplate={defaultTemplate}
              onReloadAll={loadShopData}
            />
          )}
          {tab === "customers" && (
            <CustomersTab customers={customers} userRole={user.role} onReload={loadShopData} />
          )}
          {tab === "products" && (
            <ProductsTab products={products} userRole={user.role} onReload={loadShopData} />
          )}
          {tab === "copyBill" && (
            <CopyBillTab
              shop={shop}
              userRole={user.role}
              templates={templates}
              onTemplatesChanged={loadShopData}
              onShopUpdated={(updated) => setShop(updated)}
            />
          )}
          {tab === "settings" && (
            <ShopSettingsTab
              shop={shop}
              userRole={user.role}
              onShopUpdated={(updated) => setShop(updated)}
              onReloadAll={loadShopData}
            />
          )}
        </main>
      </div>

      {/* Native Mobile Bottom Tab Bar */}
      <nav className="mobile-bottom-bar" aria-label="Mobile Navigation">
        {navItems.map((n) => {
          const Icon = n.icon;
          return (
            <button
              key={n.id}
              type="button"
              className={`m-tab-btn ${tab === n.id ? "active" : ""}`}
              onClick={() => setTab(n.id)}
            >
              <Icon size={20} />
              <span>{n.label.split("/")[0].trim()}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
