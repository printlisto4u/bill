import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Smartphone, KeyRound, Globe } from "lucide-react";
import { api, setTokens } from "../api.js";

export default function AuthScreen({ onAuthenticated }) {
  const { t, i18n } = useTranslation();
  const [step, setStep] = useState("phone"); // phone | otp
  const [phone, setPhone] = useState("");
  const [shopName, setShopName] = useState("");
  const [otp, setOtp] = useState("");
  const [devOtp, setDevOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const toggleLang = () => {
    const next = i18n.language === "hi" ? "en" : "hi";
    i18n.changeLanguage(next);
    localStorage.setItem("dukaanbill_lang", next);
  };

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await api.requestOtp({
        phone,
        shopName: shopName.trim() || undefined,
        language: i18n.language === "hi" ? "hi" : "en",
      });
      if (res.devOtp) setDevOtp(res.devOtp);
      setStep("otp");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await api.verifyOtp({ phone, otp });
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

        <h1 className="auth-title">{t("auth.title")}</h1>
        <p className="auth-sub">{t("auth.subtitle")}</p>

        {error && <div className="alert-error">{error}</div>}

        {step === "phone" ? (
          <form onSubmit={handleRequestOtp} className="stack-md">
            <label className="field">
              <span>{t("auth.phoneLabel")}</span>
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

            <label className="field">
              <span>{t("auth.shopNameLabel")}</span>
              <input
                type="text"
                placeholder={t("auth.shopNamePlaceholder")}
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
              />
            </label>

            <button type="submit" className="btn-primary-lg" disabled={loading || phone.length < 10}>
              {loading ? t("common.loading") : t("auth.sendOtp")}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="stack-md">
            {devOtp && (
              <div className="alert-info">
                {t("auth.devOtpHint")} <b>{devOtp}</b>
              </div>
            )}

            <label className="field">
              <span>{t("auth.otpLabel")}</span>
              <div className="input-icon">
                <KeyRound size={18} />
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  placeholder="123456"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                />
              </div>
            </label>

            <button type="submit" className="btn-primary-lg" disabled={loading || otp.length !== 6}>
              {loading ? t("common.loading") : t("auth.verifyOtp")}
            </button>

            <button
              type="button"
              className="btn-secondary-lg"
              onClick={() => {
                setStep("phone");
                setOtp("");
                setDevOtp("");
              }}
            >
              {t("auth.changePhone")}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
