import React from "react";
import Sidebar from "./Sidebar";
import { useLanguage } from "../utils/i18n";

export default function AppLayout({ children }) {
  const { t } = useLanguage();

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        {t("nav.skipToContent", "Skip to main content")}
      </a>
      <Sidebar />
      <main id="main-content" className="content-area" tabIndex={-1}>
        <div className="content-main">{children}</div>
        <footer className="clinical-disclaimer" role="note" aria-label={t("disclaimer.badge", "Clinical Decision Support")}>
          <svg
            aria-hidden="true"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="clinical-disclaimer__icon"
          >
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="16" x2="12" y2="12" />
            <line x1="12" y1="8" x2="12.01" y2="8" />
          </svg>
          <span className="clinical-disclaimer__badge">
            {t("disclaimer.badge", "Clinical Decision Support")}
          </span>
          <span className="clinical-disclaimer__text">
            {t(
              "disclaimer.text",
              "BioLens AI outputs are intended for preliminary screening and decision support only. All findings must be reviewed and confirmed by a qualified clinician or pathologist."
            )}
          </span>
        </footer>
      </main>
    </div>
  );
}
