import { useEffect, useState } from "react";
import { Download, X, Share } from "lucide-react";

/**
 * Native App Install Banner:
 * - On Android / Chrome / Edge: triggers native `beforeinstallprompt` for 1-tap home-screen install.
 * - On iOS Safari (when not already standalone): shows concise "Tap Share -> Add to Home Screen" hint.
 */
export default function InstallAppBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showIosTip, setShowIosTip] = useState(false);
  const [dismissed, setDismissed] = useState(
    () => sessionStorage.getItem("dukaanbill_install_dismissed") === "1"
  );

  useEffect(() => {
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone === true;
    if (isStandalone) return;

    const handler = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener("beforeinstallprompt", handler);

    const ua = navigator.userAgent || "";
    const isIos = /iPhone|iPad|iPod/i.test(ua);
    const isSafari = /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS/i.test(ua);
    if (isIos && isSafari) {
      setShowIosTip(true);
    }

    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  if (dismissed || (!deferredPrompt && !showIosTip)) return null;

  const dismiss = () => {
    setDismissed(true);
    sessionStorage.setItem("dukaanbill_install_dismissed", "1");
  };

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice?.outcome === "accepted") {
      setDeferredPrompt(null);
    }
  };

  return (
    <div className="install-banner no-print">
      <div className="install-banner-left">
        <div className="install-banner-icon">📲</div>
        <div>
          <div className="install-banner-title">Install DukaanBill App</div>
          <div className="install-banner-sub">
            {deferredPrompt
              ? "Fast fullscreen mobile billing from your home screen"
              : "Tap Share → Add to Home Screen for fullscreen app"}
          </div>
        </div>
      </div>
      <div className="install-banner-actions">
        {deferredPrompt ? (
          <button type="button" className="btn-primary-sm" onClick={handleInstall}>
            <Download size={14} /> Install
          </button>
        ) : (
          <span className="install-ios-pill">
            <Share size={13} /> Add to Home
          </span>
        )}
        <button type="button" className="install-close-btn" onClick={dismiss} aria-label="Dismiss">
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
