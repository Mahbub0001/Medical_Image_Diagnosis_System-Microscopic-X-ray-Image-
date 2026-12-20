import React, { useState, useEffect } from "react";
import { api } from "../api/client";
import { useLanguage } from "../utils/i18n";
import RagKnowledgeManager from "../components/RagKnowledgeManager";

const CONDITIONS = [
  {
    name: "Malaria",
    modality: "Peripheral Blood Smear",
    backbone: "ResNet-18 Ensemble",
    classes: ["Parasitized", "Uninfected"],
    color: "var(--mod-malaria)",
    soft: "var(--danger-soft)",
    border: "var(--danger-border)",
  },
  {
    name: "Anemia",
    modality: "Peripheral Blood Smear",
    backbone: "ResNet-18 Ensemble",
    classes: ["Anemic", "Normal"],
    color: "var(--mod-anemia)",
    soft: "var(--warning-soft)",
    border: "var(--warning-border)",
  },
  {
    name: "Leukemia",
    modality: "Peripheral Blood Smear",
    backbone: "ResNet-18 Ensemble",
    classes: ["Benign", "Early", "Pre", "Pro"],
    color: "var(--mod-leukemia)",
    soft: "var(--indigo-soft)",
    border: "var(--indigo-border)",
  },
  {
    name: "Lung X-Ray",
    modality: "Chest Radiograph",
    backbone: "ResNet-18 Classifier",
    classes: ["Normal", "Pneumonia", "Tuberculosis"],
    color: "var(--mod-lung)",
    soft: "var(--success-soft)",
    border: "var(--success-border)",
  },
];

export default function ModelInfoPage() {
  const { t } = useLanguage();
  const [modelAccuracy, setModelAccuracy] = useState({});

  useEffect(() => {
    api
      .get("/admin/summary")
      .then((res) => {
        if (res.data?.model_accuracy) {
          setModelAccuracy(res.data.model_accuracy);
        }
      })
      .catch(() => {});
  }, []);

  const pipelineStages = [
    {
      step: "1",
      title: t("models.stage1Title", "Pre-Inference Quality & Domain Gate"),
      desc: t(
        "models.stage1Desc",
        "Every uploaded image is checked for minimum spatial resolution, Laplacian focus sharpness, and routed through a Domain Routing CNN to verify that blood smears and chest radiographs match the selected diagnostic pipeline."
      ),
      accent: "var(--primary)",
      soft: "var(--primary-soft)",
      border: "var(--primary-border)",
    },
    {
      step: "2",
      title: t("models.stage2Title", "Disease Ensemble / ResNet-18 Inference"),
      desc: t(
        "models.stage2Desc",
        "Validated scans are normalized and evaluated by modality-specific ResNet-18 neural networks producing calibrated class probabilities, certainty bands (High / Medium / Low), and clinical risk stratification."
      ),
      accent: "var(--success)",
      soft: "var(--success-soft)",
      border: "var(--success-border)",
    },
    {
      step: "3",
      title: t("models.stage3Title", "Grad-CAM Layer4 Explainability & PDF Report"),
      desc: t(
        "models.stage3Desc",
        "Gradient-weighted Class Activation Mapping (Grad-CAM) on the final convolutional block (layer4) highlights cellular or pulmonary regions driving the prediction, bundled into a QR-verified PDF report."
      ),
      accent: "var(--indigo)",
      soft: "var(--indigo-soft)",
      border: "var(--indigo-border)",
    },
  ];

  const qualityGates = [
    {
      label: t("models.gateRes", "Minimum Resolution"),
      rule: ">= 100 x 100 px",
      detail: t("models.gateResDetail", "Rejects thumbnails or severely downsampled captures lacking cellular or thoracic detail."),
    },
    {
      label: t("models.gateBlur", "Laplacian Blur Check"),
      rule: "2D Laplacian Variance",
      detail: t("models.gateBlurDetail", "Computes finite-difference Laplacian variance to flag out-of-focus microscope slides or motion-blurred radiographs."),
    },
    {
      label: t("models.gateDomain", "Domain Validity Router"),
      rule: "Blood vs. X-Ray vs. OOD",
      detail: t("models.gateDomainDetail", "Prevents non-medical photos or mismatched modalities from generating misleading diagnostic scores."),
    },
  ];

  return (
    <div className="page">
      <div className="page-header">
        <h2>{t("models.title", "AI Architecture & Clinical Validation")}</h2>
        <p>{t("models.subtitle", "Technical overview of BioLens two-stage diagnostic pipeline, quality gates, and explainability.")}</p>
      </div>

      {/* Diagnostic Pipeline (sequential steps 1 -> 2 -> 3) */}
      <section className="card" style={{ marginBottom: "18px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "14px" }}>
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="var(--primary)" strokeWidth="2" aria-hidden="true">
            <rect x="3" y="3" width="7" height="7" rx="1.5" />
            <rect x="14" y="3" width="7" height="7" rx="1.5" />
            <rect x="14" y="14" width="7" height="7" rx="1.5" />
            <rect x="3" y="14" width="7" height="7" rx="1.5" />
          </svg>
          <h3 className="section-heading" style={{ margin: 0 }}>
            {t("models.pipelineHeading", "Two-Stage Diagnostic Pipeline")}
          </h3>
        </div>
        <div className="pipeline-grid">
          {pipelineStages.map((stage) => (
            <div key={stage.step} className="stage-card">
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <span
                  className="stage-card__num"
                  style={{
                    background: stage.soft,
                    color: stage.accent,
                    border: `1px solid ${stage.border}`,
                  }}
                >
                  {stage.step}
                </span>
                <h4 style={{ margin: 0, fontSize: "0.95rem", color: "var(--heading)" }}>{stage.title}</h4>
              </div>
              <p style={{ margin: 0, fontSize: "0.86rem", color: "var(--muted)", lineHeight: 1.52 }}>
                {stage.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Supported Conditions & Classes */}
      <section className="card" style={{ marginBottom: "18px" }}>
        <h3 className="section-heading">
          {t("models.conditionsHeading", "Supported Conditions & Target Classes")}
        </h3>
        <div className="conditions-grid">
          {CONDITIONS.map((cond) => {
            const avgConf = modelAccuracy[cond.name];
            return (
              <div key={cond.name} className="inset-panel" style={{ display: "grid", gap: "8px", alignContent: "start" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <span aria-hidden="true" className="stat-card__dot" style={{ backgroundColor: cond.color }} />
                    <strong style={{ fontSize: "0.98rem", color: "var(--heading)" }}>{cond.name}</strong>
                  </div>
                  {avgConf ? (
                    <span
                      className="tabular-nums"
                      style={{
                        fontSize: "0.75rem",
                        fontWeight: 700,
                        color: cond.color,
                        background: cond.soft,
                        border: `1px solid ${cond.border}`,
                        padding: "2px 8px",
                        borderRadius: "var(--radius-pill)",
                      }}
                    >
                      Avg {(avgConf * 100).toFixed(1)}%
                    </span>
                  ) : null}
                </div>
                <div style={{ fontSize: "0.8rem", color: "var(--muted)" }}>
                  {cond.modality}
                </div>
                <div style={{ fontSize: "0.78rem", color: "var(--label-color)", fontWeight: 600 }}>
                  {cond.backbone}
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginTop: "2px" }}>
                  {cond.classes.map((cls) => (
                    <span key={cls} className="class-chip">
                      {cls}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Quality Gates & Explainable AI */}
      <div className="form-grid-2">
        <section className="card">
          <h3 className="section-heading">
            {t("models.qualityGatesHeading", "Input Quality Gates")}
          </h3>
          <div style={{ display: "grid", gap: "10px" }}>
            {qualityGates.map((gate) => (
              <div key={gate.label} className="inset-panel">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "6px", marginBottom: "4px" }}>
                  <strong style={{ fontSize: "0.9rem", color: "var(--heading)" }}>{gate.label}</strong>
                  <code>{gate.rule}</code>
                </div>
                <p style={{ margin: 0, fontSize: "0.84rem", color: "var(--muted)", lineHeight: 1.48 }}>
                  {gate.detail}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="card" style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <h3 className="section-heading" style={{ margin: 0 }}>
            {t("models.xaiHeading", "Explainable AI (Grad-CAM layer4)")}
          </h3>
          <p style={{ margin: 0, fontSize: "0.9rem", color: "var(--text)", lineHeight: 1.58 }}>
            {t(
              "models.xaiBody",
              "BioLens computes Gradient-weighted Class Activation Maps (Grad-CAM) from the final residual stage (layer4) of each ResNet-18 classifier. Output visualizations present a synchronized 3-panel view (Original Input | Activation Map | Clinical Overlay) so clinicians can verify whether the model attended to relevant cellular inclusions or pulmonary opacities."
            )}
          </p>
          <div className="clinical-warning-banner" style={{ marginBottom: 0, marginTop: "auto" }}>
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z" />
            </svg>
            <div>
              <p className="clinical-warning-banner__title">
                {t("models.disclaimerHeading", "Clinical Limitations & Decision-Support Disclaimer")}
              </p>
              <p className="clinical-warning-banner__desc">
                {t(
                  "models.disclaimerBody",
                  "BioLens is an AI-assisted screening and decision-support tool, not a standalone diagnostic device. Low or medium certainty outputs, atypical stain preparations, or poor-quality captures require manual review by a qualified pathologist or radiologist."
                )}
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* Feature #5: Live RAG Knowledge Base Auto-Ingestion */}
      <RagKnowledgeManager />
    </div>
  );
}
