import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Smartphone, Building2, Globe } from "lucide-react";
import { api, setTokens } from "../api.js";

export default function AuthScreen({ onAuthenticated }) {
  const { t, i18n } = useTranslation();
  const [mode, setMode] = useState("signup"); // signup | login
  const [phone, setPhone] = useState("");
  const [shopName, setShopName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const toggleLang = () => {
    const next = i18n.language === "hi" ? "en" : "hi";
    i18n.changeLanguage(next);
    localStorage.setItem("dukaanbill_lang", next);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await api.login({
        mode,
        phone,
        shopName: mode === "signup" ? shopName.trim() : undefined,
        language: i18n.language === "hi" ? "hi" : "en",
      });
      setTokens({ accessToken: res.accessToken, refreshToken: res.refreshToken });
      onAuthenticated(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div className="auth-top">
          <div className="brand-badge">🧾 {t("appName")}</div>
          <button type="button" className="btn-ghost-sm" onClick={toggleLang}>
            <Globe size={16} />
            <span>{i18n.language === "hi" ? "English" : "हिंदी"}</span>
          </button>
        </div>

        <div className="subtab-bar" style={{ marginTop: 16 }}>
          <button
            type="button"
            className={`subtab-btn ${mode === "signup" ? "active" : ""}`}
            style={{ flex: 1 }}
            onClick={() => {
              setMode("signup");
              setError("");
            }}
          >
            {t("auth.signupTab")}
          </button>
          <button
            type="button"
            className={`subtab-btn ${mode === "login" ? "active" : ""}`}
            style={{ flex: 1 }}
            onClick={() => {
              setMode("login");
              setError("");
            }}
          >
            {t("auth.loginTab")}
          </button>
        </div>

        <h1 className="auth-title">
          {mode === "signup" ? t("auth.signupTitle") : t("auth.title")}
        </h1>
        <p className="auth-sub">{t("auth.subtitle")}</p>

        {error && <div className="alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="stack-md">
          {mode === "signup" && (
            <label className="field">
              <span>{t("auth.companyNameLabel")} *</span>
              <div className="input-icon">
                <Building2 size={18} />
                <input
                  type="text"
                  required
                  placeholder={t("auth.companyNamePlaceholder")}
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                />
              </div>
            </label>
          )}

          <label className="field">
            <span>{t("auth.phoneLabel")} *</span>
            <div className="input-icon">
              <Smartphone size={18} />
              <input
                type="tel"
                inputMode="numeric"
                maxLength={10}
                required
                placeholder={t("auth.phonePlaceholder")}
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
              />
            </div>
          </label>

          <button
            type="submit"
            className="btn-primary-lg"
            disabled={
              loading ||
              phone.length < 10 ||
              (mode === "signup" && !shopName.trim())
            }
          >
            {loading
              ? t("common.loading")
              : mode === "signup"
              ? t("auth.signupBtn")
              : t("auth.loginBtn")}
          </button>
        </form>
      </div>
    </div>
  );
}
