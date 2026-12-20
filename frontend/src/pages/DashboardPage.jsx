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
      accent: "var(--mod-blood)",
      soft: "var(--primary-soft)",
      border: "var(--primary-border)",
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" width="21" height="21" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 22a7 7 0 0 0 7-7c0-4.3-7-13-7-13S5 10.7 5 15a7 7 0 0 0 7 7z" />
        </svg>
      ),
    },
    {
      to: "/lung",
      title: t("dashboard.actionLungTitle", "Lung X-Ray Classifier"),
      desc: t("dashboard.actionLungDesc", "Evaluate chest radiographs for Pneumonia, Tuberculosis, or Normal lungs."),
      cta: t("dashboard.startLung", "Start Lung X-Ray"),
      accent: "var(--mod-lung)",
      soft: "var(--success-soft)",
      border: "var(--success-border)",
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" width="21" height="21" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v9" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.5 0-3-1-4.5-1C4.5 7 3 9.5 3 13c0 4 2 7 5 7 2 0 3-1.5 3-4V9" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c1.5 0 3-1 4.5-1C19.5 7 21 9.5 21 13c0 4-2 7-5 7-2 0-3-1.5-3-4V9" />
        </svg>
      ),
    },
    {
      to: "/models",
      title: t("dashboard.actionModelsTitle", "AI Architecture & Validation"),
      desc: t("dashboard.actionModelsDesc", "Inspect the 2-stage routing pipeline, quality gates, and Grad-CAM XAI."),
      cta: t("dashboard.viewValidation", "View AI Validation"),
      accent: "var(--mod-models)",
      soft: "var(--indigo-soft)",
      border: "var(--indigo-border)",
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" width="21" height="21" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          <path strokeLinecap="round" strokeLinejoin="round" d="m9 12 2 2 4-4" />
        </svg>
      ),
    },
  ];

  const modalities = [
    {
      name: t("disease.malaria", "Malaria"),
      color: "var(--mod-malaria)",
      desc: t("dashboard.malariaInfo", "Detects Plasmodium-parasitized vs. uninfected erythrocytes in thin blood smears."),
    },
    {
      name: t("disease.anemia", "Anemia"),
      color: "var(--mod-anemia)",
      desc: t("dashboard.anemiaInfo", "Evaluates red blood cell morphology for signs of anemic vs. normal profiles."),
    },
    {
      name: t("disease.leukemia", "Leukemia"),
      color: "var(--mod-leukemia)",
      desc: t("dashboard.leukemiaInfo", "Classifies acute lymphoblastic leukemia stages (Benign, Early, Pre, Pro)."),
    },
    {
      name: t("disease.lungXray", "Lung X-Ray"),
      color: "var(--mod-lung)",
      desc: t("dashboard.lungInfo", "Screens chest radiographs for Normal, Pneumonia, or Tuberculosis patterns."),
    },
  ];

  return (
    <div className="page">
      <div className="page-header">
        <h2>{t("dashboard.title", "Clinical Diagnostics Dashboard")}</h2>
        <p>{t("dashboard.subtitle", "Multi-modality AI screening overview across peripheral blood smears and chest radiographs.")}</p>
      </div>

      <StatsCards />

      <section className="quick-actions-grid" aria-label="Quick screening actions">
        {quickActions.map((action) => (
          <Link
            key={action.to}
            to={action.to}
            className="action-card"
            style={{
              "--card-accent": action.accent,
              "--card-accent-soft": action.soft,
              "--card-accent-border": action.border,
            }}
          >
            <div className="action-card__head">
              <div className="action-card__icon">{action.icon}</div>
              <div>
                <h3 className="action-card__title">{action.title}</h3>
                <p className="action-card__desc">{action.desc}</p>
              </div>
            </div>
            <span className="action-card__cta">
              {action.cta}
              <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
              </svg>
            </span>
          </Link>
        ))}
      </section>

      <div className="dashboard-grid">
        <div className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", marginBottom: "14px" }}>
            <h3 className="section-heading" style={{ margin: 0 }}>
              {t("dashboard.recentPrediction", "Latest Diagnostic Result")}
            </h3>
            <Link to="/history" style={{ fontSize: "0.84rem", fontWeight: 600 }}>
              {t("dashboard.viewAllHistory", "View all")}
            </Link>
          </div>

          {loading ? (
            <p style={{ color: "var(--muted)", margin: 0 }}>{t("common.loading", "Loading...")}</p>
          ) : latest ? (
            <div style={{ display: "grid", gap: "14px" }}>
              <div className="inset-panel">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", flexWrap: "wrap", marginBottom: "12px" }}>
                  <span style={{ fontWeight: 700, fontSize: "1.02rem", color: "var(--heading)" }}>
                    {latest.predicted_disease} — {latest.predicted_class}
                  </span>
                  <span className={getRiskBadgeClass(latest.risk_level)}>{latest.risk_level}</span>
                </div>
                <div className="finding-kv-list">
                  <div className="finding-kv">
                    <span className="finding-kv__label">{t("common.patient", "Patient")}</span>
                    <span className="finding-kv__val">{latest.patient_name || "User"}</span>
                  </div>
                  <div className="finding-kv">
                    <span className="finding-kv__label">{t("common.confidence", "Confidence")}</span>
                    <span className="finding-kv__val">{formatConfidence(latest.confidence)}</span>
                  </div>
                  <div className="finding-kv">
                    <span className="finding-kv__label">{t("common.certainty", "Certainty")}</span>
                    <span className="finding-kv__val">{latest.certainty || "N/A"}</span>
                  </div>
                  <div className="finding-kv">
                    <span className="finding-kv__label">{t("common.date", "Date")}</span>
                    <span className="finding-kv__val">
                      {latest.created_at ? new Date(latest.created_at).toLocaleDateString() : "N/A"}
                    </span>
                  </div>
                </div>
              </div>

              {recentPredictions.length > 1 && (
                <div>
                  <div style={{ fontSize: "0.82rem", fontWeight: 600, color: "var(--muted)", marginBottom: "8px" }}>
                    {t("dashboard.recentActivity", "Earlier Scans")}
                  </div>
                  <div className="recent-list">
                    {recentPredictions.slice(1, 5).map((item) => (
                      <div key={item.id} className="recent-row">
                        <span className="recent-row__title">
                          {item.predicted_disease}:{" "}
                          <span style={{ fontWeight: 500, color: "var(--text)" }}>{item.predicted_class}</span>
                        </span>
                        <div className="recent-row__meta">
                          <span>{formatConfidence(item.confidence)}</span>
                          <span className={getRiskBadgeClass(item.risk_level)}>{item.risk_level}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="inset-panel" style={{ textAlign: "center", padding: "28px 18px" }}>
              <p style={{ margin: "0 0 14px", color: "var(--muted)", fontSize: "0.9rem" }}>
                {t("dashboard.noPredictions", "No predictions recorded yet. Start a Blood Smear or Lung X-Ray scan.")}
              </p>
              <Link to="/upload" className="primary-btn">
                {t("dashboard.startBlood", "Start Blood Smear")}
              </Link>
            </div>
          )}
        </div>

        <PredictionSummaryChart />
      </div>

      <section className="card" aria-label={t("dashboard.supportedModalities", "Supported Screening Modalities")}>
        <h3 className="section-heading">
          {t("dashboard.supportedModalities", "Supported Screening Modalities")}
        </h3>
        <div className="modality-strip">
          {modalities.map((mod) => (
            <div key={mod.name} className="modality-item">
              <div className="modality-item__head">
                <span aria-hidden="true" className="stat-card__dot" style={{ backgroundColor: mod.color }} />
                <span>{mod.name}</span>
              </div>
              <p className="modality-item__desc">{mod.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
