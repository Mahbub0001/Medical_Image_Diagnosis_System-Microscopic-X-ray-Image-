import React, { Suspense, lazy } from "react";
import { Routes, Route } from "react-router-dom";
import AppLayout from "./components/AppLayout";
import MobileNavigationHandler from "./components/MobileNavigationHandler";
import { LanguageProvider, useLanguage } from "./utils/i18n";

// Lazy load pages to split the application bundle
const DashboardPage = lazy(() => import("./pages/DashboardPage"));
const UploadPage = lazy(() => import("./pages/UploadPage"));
const LungXrayPage = lazy(() => import("./pages/LungXrayPage"));
const HistoryPage = lazy(() => import("./pages/HistoryPage"));
const ModelInfoPage = lazy(() => import("./pages/ModelInfoPage"));
const VerifyReportPage = lazy(() => import("./pages/VerifyReportPage"));

function PageFallback() {
  const { t } = useLanguage();
  return (
    <div
      className="page"
      style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "60vh" }}
    >
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "15px" }}>
        <div className="spinner-glow"></div>
        <div className="loading-text">{t("common.loadingPage", "Loading clinical module...")}</div>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <AppLayout>
        {/* Handles hardware back button on Android and native platform theming */}
        <MobileNavigationHandler />

        <Suspense fallback={<PageFallback />}>
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/upload" element={<UploadPage />} />
            <Route path="/lung" element={<LungXrayPage />} />
            <Route path="/history" element={<HistoryPage />} />
            <Route path="/models" element={<ModelInfoPage />} />
            <Route path="/verify/:predictionId" element={<VerifyReportPage />} />
          </Routes>
        </Suspense>
      </AppLayout>
    </LanguageProvider>
  );
}
