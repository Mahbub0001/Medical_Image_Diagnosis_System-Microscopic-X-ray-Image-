import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import StatsCards from "../components/StatsCards";
import PredictionSummaryChart from "../components/PredictionSummaryChart";
import { api } from "../api/client";
import { useLanguage } from "../utils/i18n";

export default function DashboardPage() {
  const { t } = useLanguage();
  const [recentPredictions, setRecentPredictions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRecentPredictions();
  }, []);

  const fetchRecentPredictions = async () => {
    try {
      const response = await api.get("/predict/history", { params: { limit: 5 } });
      const predictions = Array.isArray(response.data) ? response.data : [];
      setRecentPredictions(predictions);
    } catch (err) {
      console.error("Error fetching recent predictions:", err);
    } finally {
      setLoading(false);
    }
  };

  const formatConfidence = (confidence) => {
    if (confidence === undefined || confidence === null) return "N/A";
    return `${(confidence * 100).toFixed(1)}%`;
  };

  const getRiskBadgeClass = (riskLevel) => {
    const r = (riskLevel || "").toLowerCase();
    if (r.includes("low")) return "status-badge low";
    if (r.includes("mod")) return "status-badge moderate";
    if (r.includes("high")) return "status-badge high";
    return "status-badge review";
  };

  const latest = recentPredictions[0] || null;

  const quickActions = [
    {
      to: "/upload",
      title: t("dashboard.actionBloodTitle", "Blood Smear Analysis"),
      desc: t("dashboard.actionBloodDesc", "Screen peripheral blood smears for Malaria, Anemia, or Leukemia."),
      cta: t("dashboard.startBlood", "Start Blood Smear"),
      accent: "#0891b2",
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 3.104v5.714a2.25 2.25 0 0 1-.659 1.591L5 14.5M9.75 3.104c-.251.023-.501.05-.75.082m.75-.082a24.301 24.301 0 0 1 4.5 0m0 0v5.714c0 .597.237 1.17.659 1.591L19.8 15.3M14.25 3.104c.251.023.501.05.75.082M19.8 15.3l-1.57.393A9.065 9.065 0 0 1 12 15a9.065 9.065 0 0 0-6.23-.693L5 14.5m14.8.8 1.402 1.402c1.232 1.232.65 3.318-1.067 3.611A48.309 48.309 0 0 1 12 21c-2.773 0-5.491-.235-8.135-.687-1.718-.293-2.3-2.379-1.067-3.61L5 14.5" />
        </svg>
      )
    },
    {
      to: "/lung",
      title: t("dashboard.actionLungTitle", "Lung X-Ray Classifier"),
      desc: t("dashboard.actionLungDesc", "Evaluate chest radiographs for Pneumonia, Tuberculosis, or Normal lungs."),
      cta: t("dashboard.startLung", "Start Lung X-Ray"),
      accent: "#059669",
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m0-12.5c-2.2 0-4.2 1.1-5.4 3.1-1.3 2.2-1.8 5.2-1.6 7.8.1 1.1 1 2.1 2.1 2.1h2.4c.8 0 1.5-.7 1.5-1.5v-8m1-4c2.2 0 4.2 1.1 5.4 3.1 1.3 2.2 1.8 5.2 1.6 7.8-.1 1.1-1 2.1-2.1 2.1h-2.4c-.8 0-1.5-.7-1.5-1.5v-8" />
        </svg>
      )
    },
    {
      to: "/models",
      title: t("dashboard.actionModelsTitle", "AI Architecture & Validation"),
      desc: t("dashboard.actionModelsDesc", "Inspect the 2-stage routing pipeline, quality gates, and Grad-CAM XAI."),
      cta: t("dashboard.viewValidation", "View AI Validation"),
      accent: "#4f46e5",
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75m-3-7.036A11.959 11.959 0 0 1 3.598 6 11.99 11.99 0 0 0 3 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285Z" />
        </svg>
      )
    }
  ];

  return (
    <div className="page">
      <div className="page-header">
        <h2>{t("dashboard.title", "Clinical Diagnostics Dashboard")}</h2>
        <p>{t("dashboard.subtitle", "Multi-modality AI screening overview across peripheral blood smears and chest radiographs.")}</p>
      </div>

      <StatsCards />

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
          gap: "16px",
          marginBottom: "24px"
        }}
      >
        {quickActions.map((action) => (
          <Link
            key={action.to}
            to={action.to}
            className="card"
            style={{
              textDecoration: "none",
              color: "inherit",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              gap: "14px",
              borderTop: `3px solid ${action.accent}`,
              minHeight: "148px"
            }}
          >
            <div style={{ display: "flex", alignItems: "flex-start", gap: "12px" }}>
              <div
                style={{
                  width: "40px",
                  height: "40px",
                  borderRadius: "10px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  background: `${action.accent}18`,
                  color: action.accent,
                  flexShrink: 0
                }}
              >
                {action.icon}
              </div>
              <div>
                <h3 style={{ margin: "0 0 4px 0", fontSize: "1.02rem", color: "var(--heading)" }}>
                  {action.title}
                </h3>
                <p style={{ margin: 0, fontSize: "0.86rem", color: "var(--muted)", lineHeight: 1.45 }}>
                  {action.desc}
                </p>
              </div>
            </div>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                fontSize: "0.85rem",
                fontWeight: 600,
                color: action.accent
              }}
            >
              {action.cta}
              <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
              </svg>
            </span>
          </Link>
        ))}
      </div>

      <div className="dashboard-grid">
        <div className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
            <h3 style={{ margin: 0 }}>{t("dashboard.recentPrediction", "Latest Diagnostic Result")}</h3>
            <Link to="/history" style={{ fontSize: "0.82rem", fontWeight: 600 }}>
              {t("dashboard.viewAllHistory", "View all")}
            </Link>
          </div>
          {loading ? (
            <p style={{ color: "var(--muted)" }}>{t("common.loading", "Loading...")}</p>
          ) : latest ? (
            <div style={{ display: "grid", gap: "10px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                <span style={{ fontWeight: 700, fontSize: "1.05rem", color: "var(--heading)" }}>
                  {latest.predicted_disease} — {latest.predicted_class}
                </span>
                <span className={getRiskBadgeClass(latest.risk_level)}>{latest.risk_level}</span>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", fontSize: "0.88rem" }}>
                <div>
                  <span style={{ color: "var(--muted)" }}>{t("common.patient", "Patient")}: </span>
                  <strong>{latest.patient_name || "User"}</strong>
                </div>
                <div>
                  <span style={{ color: "var(--muted)" }}>{t("common.confidence", "Confidence")}: </span>
                  <strong>{formatConfidence(latest.confidence)}</strong>
                </div>
                <div>
                  <span style={{ color: "var(--muted)" }}>{t("common.certainty", "Certainty")}: </span>
                  <strong>{latest.certainty || "N/A"}</strong>
                </div>
                <div>
                  <span style={{ color: "var(--muted)" }}>{t("common.date", "Date")}: </span>
                  <span>{latest.created_at ? new Date(latest.created_at).toLocaleDateString() : "N/A"}</span>
                </div>
              </div>

              {recentPredictions.length > 1 && (
                <div style={{ borderTop: "1px solid var(--border)", paddingTop: "10px", marginTop: "4px" }}>
                  <div style={{ fontSize: "0.78rem", fontWeight: 600, color: "var(--muted)", marginBottom: "6px", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                    {t("dashboard.recentActivity", "Earlier Scans")}
                  </div>
                  <div style={{ display: "grid", gap: "6px" }}>
                    {recentPredictions.slice(1, 4).map((item) => (
                      <div
                        key={item.id}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          fontSize: "0.83rem",
                          padding: "6px 8px",
                          borderRadius: "8px",
                          background: "var(--hover-bg)"
                        }}
                      >
                        <span>
                          <strong>{item.predicted_disease}</strong>: {item.predicted_class}
                        </span>
                        <span style={{ color: "var(--muted)" }}>{formatConfidence(item.confidence)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <p style={{ color: "var(--muted)" }}>
              {t("dashboard.noPredictions", "No predictions recorded yet. Start a Blood Smear or Lung X-Ray scan.")}
            </p>
          )}
        </div>

        <PredictionSummaryChart />

        <div className="card">
          <h3 style={{ marginTop: 0 }}>{t("dashboard.supportedModalities", "Supported Screening Modalities")}</h3>
          <ul style={{ margin: 0, paddingLeft: "18px", display: "grid", gap: "10px", fontSize: "0.9rem", lineHeight: 1.5 }}>
            <li>
              <strong>{t("disease.malaria", "Malaria")}:</strong>{" "}
              {t("dashboard.malariaInfo", "Detects Plasmodium-parasitized vs. uninfected erythrocytes in thin blood smears.")}
            </li>
            <li>
              <strong>{t("disease.anemia", "Anemia")}:</strong>{" "}
              {t("dashboard.anemiaInfo", "Evaluates red blood cell morphology for signs of anemic vs. normal profiles.")}
            </li>
            <li>
              <strong>{t("disease.leukemia", "Leukemia")}:</strong>{" "}
              {t("dashboard.leukemiaInfo", "Classifies acute lymphoblastic leukemia stages (Benign, Early, Pre, Pro).")}
            </li>
            <li>
              <strong>{t("disease.lungXray", "Lung X-Ray")}:</strong>{" "}
              {t("dashboard.lungInfo", "Screens chest radiographs for Normal, Pneumonia, or Tuberculosis patterns.")}
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
