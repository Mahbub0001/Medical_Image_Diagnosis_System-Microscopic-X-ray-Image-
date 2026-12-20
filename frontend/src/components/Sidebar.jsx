import React, { useState } from "react";
import { NavLink, Link } from "react-router-dom";
import { useTheme } from "./ThemeContext";
import { useLanguage } from "../utils/i18n";
import ServerSettingsModal from "./ServerSettingsModal";

const navItems = [
  {
    to: "/",
    end: true,
    labelKey: "nav.dashboard",
    shortKey: "nav.dashboardShort",
    fallback: "Dashboard",
    shortFallback: "Home",
    icon: (
      <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="7" height="9" rx="1.5" />
        <rect x="14" y="3" width="7" height="5" rx="1.5" />
        <rect x="14" y="12" width="7" height="9" rx="1.5" />
        <rect x="3" y="16" width="7" height="5" rx="1.5" />
      </svg>
    ),
  },
  {
    to: "/upload",
    labelKey: "nav.bloodSmear",
    shortKey: "nav.bloodShort",
    fallback: "Blood Smear",
    shortFallback: "Blood",
    icon: (
      <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22a7 7 0 0 0 7-7c0-4.3-7-13-7-13S5 10.7 5 15a7 7 0 0 0 7 7z" />
      </svg>
    ),
  },
  {
    to: "/lung",
    labelKey: "nav.lungXray",
    shortKey: "nav.lungShort",
    fallback: "Lung X-Ray",
    shortFallback: "Lung",
    icon: (
      <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 3v9" />
        <path d="M12 8c-1.5 0-3-1-4.5-1C4.5 7 3 9.5 3 13c0 4 2 7 5 7 2 0 3-1.5 3-4V9" />
        <path d="M12 8c1.5 0 3-1 4.5-1C19.5 7 21 9.5 21 13c0 4-2 7-5 7-2 0-3-1.5-3-4V9" />
      </svg>
    ),
  },
  {
    to: "/history",
    labelKey: "nav.history",
    shortKey: "nav.historyShort",
    fallback: "History",
    shortFallback: "History",
    icon: (
      <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 8v4l3 3" />
        <path d="M3.05 11a9 9 0 1 1 .5 4m-.5 5v-5h5" />
      </svg>
    ),
  },
  {
    to: "/models",
    labelKey: "nav.models",
    shortKey: "nav.modelsShort",
    fallback: "AI & Validation",
    shortFallback: "Models",
    icon: (
      <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        <path d="m9 12 2 2 4-4" />
      </svg>
    ),
  },
];

function BrandMark() {
  return (
    <div className="brand-mark" aria-hidden="true">
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 8v8" />
        <path d="M8 12h8" />
      </svg>
    </div>
  );
}

function ThemeIcon({ theme }) {
  return theme === "dark" ? (
    <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="5" />
      <line x1="12" y1="1" x2="12" y2="3" />
      <line x1="12" y1="21" x2="12" y2="23" />
      <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
      <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
      <line x1="1" y1="12" x2="3" y2="12" />
      <line x1="21" y1="12" x2="23" y2="12" />
      <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
      <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
    </svg>
  ) : (
    <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  );
}

function ServerIcon() {
  return (
    <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="3" width="20" height="7" rx="2" />
      <rect x="2" y="14" width="20" height="7" rx="2" />
      <line x1="6" y1="6.5" x2="6.01" y2="6.5" />
      <line x1="6" y1="17.5" x2="6.01" y2="17.5" />
    </svg>
  );
}

export default function Sidebar() {
  const { theme, toggleTheme } = useTheme();
  const { lang, toggleLang, t } = useLanguage();
  const [showSettings, setShowSettings] = useState(false);

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="sidebar" aria-label="Primary Navigation">
        <Link to="/" className="brand-card">
          <BrandMark />
          <div>
            <h1 className="brand-title">BioLens</h1>
            <p className="brand-subtitle">{t("nav.brandTagline", "Clinical AI Screening")}</p>
          </div>
        </Link>

        <nav className="sidebar-nav" aria-label="Main routes">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}
            >
              {item.icon}
              <span>{t(item.labelKey, item.fallback)}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button
            type="button"
            className="sidebar-util-btn"
            onClick={toggleLang}
            title={t("nav.languageTitle", "Switch Language")}
            aria-label={t("nav.languageTitle", "Switch Language")}
          >
            <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="2" y1="12" x2="22" y2="12" />
              <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
            </svg>
            <span>{lang === "en" ? "বাংলা (BN)" : "English (EN)"}</span>
          </button>

          <button
            type="button"
            className="sidebar-util-btn"
            onClick={() => setShowSettings(true)}
            title={t("nav.serverApiTitle", "Configure Backend API Server URL")}
          >
            <ServerIcon />
            <span>{t("nav.serverApi", "Server API")}</span>
          </button>

          <button
            type="button"
            className="sidebar-util-btn"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? t("nav.lightMode", "Light Mode") : t("nav.darkMode", "Dark Mode")}
          >
            <ThemeIcon theme={theme} />
            <span>
              {theme === "dark"
                ? t("nav.lightMode", "Light Mode")
                : t("nav.darkMode", "Dark Mode")}
            </span>
          </button>
        </div>
      </aside>

      {/* Mobile Compact Top Header */}
      <header className="mobile-topbar">
        <Link to="/" className="mobile-topbar__brand">
          <BrandMark />
          <span className="mobile-topbar__title">BioLens</span>
        </Link>
        <div className="mobile-topbar__actions">
          <button
            type="button"
            className="mobile-topbar__btn"
            onClick={toggleLang}
            aria-label={t("nav.languageTitle", "Switch Language")}
          >
            {lang === "en" ? "বাংলা" : "EN"}
          </button>
          <button
            type="button"
            className="mobile-topbar__btn"
            onClick={() => setShowSettings(true)}
            aria-label={t("nav.serverApi", "Server API")}
            title={t("nav.serverApi", "Server API")}
          >
            <ServerIcon />
          </button>
          <button
            type="button"
            className="mobile-topbar__btn"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? t("nav.lightMode", "Light Mode") : t("nav.darkMode", "Dark Mode")}
          >
            <ThemeIcon theme={theme} />
          </button>
        </div>
      </header>

      {/* Mobile Fixed Bottom Tab Bar */}
      <nav className="mobile-bottom-nav" aria-label="Mobile Navigation">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) => (isActive ? "mobile-tab active" : "mobile-tab")}
          >
            {item.icon}
            <span>{t(item.shortKey, item.shortFallback)}</span>
          </NavLink>
        ))}
      </nav>

      <ServerSettingsModal isOpen={showSettings} onClose={() => setShowSettings(false)} />
    </>
  );
}
