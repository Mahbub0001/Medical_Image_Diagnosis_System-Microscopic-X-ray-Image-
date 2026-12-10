import React, { useState, useEffect } from "react";
import { api } from "../api/client";
import { useLanguage } from "../utils/i18n";

const CONDITIONS = [
  {
    name: "Malaria",
    modality: "Peripheral Blood Smear",
    backbone: "ResNet-18 Ensemble",
    classes: ["Parasitized", "Uninfected"],
    color: "#dc2626"
  },
  {
    name: "Anemia",
    modality: "Peripheral Blood Smear",
    backbone: "ResNet-18 Ensemble",
    classes: ["Anemic", "Normal"],
    color: "#d97706"
  },
  {
    name: "Leukemia",
    modality: "Peripheral Blood Smear",
    backbone: "ResNet-18 Ensemble",
    classes: ["Benign", "Early", "Pre", "Pro"],
    color: "#4f46e5"
  },
  {
    name: "Lung X-Ray",
    modality: "Chest Radiograph",
    backbone: "ResNet-18 Classifier",
    classes: ["Normal", "Pneumonia", "Tuberculosis"],
    color: "#059669"
  }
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
      step: "01",
      title: t("models.stage1Title", "Pre-Inference Quality & Domain Gate"),
      desc: t(
        "models.stage1Desc",
        "Every uploaded image is checked for minimum spatial resolution, Laplacian focus sharpness, and routed through a Domain Routing CNN to verify that blood smears and chest radiographs match the selected diagnostic pipeline."
      ),
      accent: "#0891b2"
    },
    {
      step: "02",
      title: t("models.stage2Title", "Disease Ensemble / ResNet-18 Inference"),
      desc: t(
        "models.stage2Desc",
        "Validated scans are normalized and evaluated by modality-specific ResNet-18 neural networks producing calibrated class probabilities, certainty bands (High / Medium / Low), and clinical risk stratification."
      ),
      accent: "#059669"
    },
    {
      step: "03",
      title: t("models.stage3Title", "Grad-CAM Layer4 Explainability & PDF Report"),
      desc: t(
        "models.stage3Desc",
        "Gradient-weighted Class Activation Mapping (Grad-CAM) on the final convolutional block (layer4) highlights cellular or pulmonary regions driving the prediction, bundled into a QR-verified PDF report."
      ),
      accent: "#4f46e5"
    }
  ];

  const qualityGates = [
    {
      label: t("models.gateRes", "Minimum Resolution"),
      rule: ">= 100 x 100 px",
      detail: t("models.gateResDetail", "Rejects thumbnails or severely downsampled captures lacking cellular or thoracic detail.")
    },
    {
      label: t("models.gateBlur", "Laplacian Blur Check"),
      rule: "2D Laplacian Variance",
      detail: t("models.gateBlurDetail", "Computes finite-difference Laplacian variance to flag out-of-focus microscope slides or motion-blurred radiographs.")
    },
    {
      label: t("models.gateDomain", "Domain Validity Router"),
      rule: "Blood vs. Chest X-Ray vs. Out-of-Domain",
      detail: t("models.gateDomainDetail", "Prevents non-medical photos or mismatched modalities from generating misleading diagnostic scores.")
    }
  ];

  return (
    <div className="page">
      <div className="page-header">
        <h2>{t("models.title", "AI Architecture & Clinical Validation")}</h2>
        <p>{t("models.subtitle", "Technical overview of BioLens two-stage diagnostic pipeline, quality gates, and explainability.")}</p>
      </div>

      {/* Two-Stage Pipeline */}
      <div className="card" style={{ marginBottom: "24px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "16px" }}>
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="var(--primary)" strokeWidth="2" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6A2.25 2.25 0 0 1 6 3.75h2.25A2.25 2.25 0 0 1 10.5 6v2.25a2.25 2.25 0 0 1-2.25 2.25H6a2.25 2.25 0 0 1-2.25-2.25V6ZM3.75 15.75A2.25 2.25 0 0 1 6 13.5h2.25a2.25 2.25 0 0 1 2.25 2.25V18a2.25 2.25 0 0 1-2.25 2.25H6A2.25 2.25 0 0 1 3.75 18v-2.25ZM13.5 6a2.25 2.25 0 0 1 2.25-2.25H18A2.25 2.25 0 0 1 20.25 6v2.25A2.25 2.25 0 0 1 18 10.5h-2.25a2.25 2.25 0 0 1-2.25-2.25V6ZM13.5 15.75a2.25 2.25 0 0 1 2.25-2.25H18a2.25 2.25 0 0 1 2.25 2.25V18A2.25 2.25 0 0 1 18 20.25h-2.25A2.25 2.25 0 0 1 13.5 18v-2.25Z" />
          </svg>
          <h3 style={{ margin: 0 }}>{t("models.pipelineHeading", "Two-Stage Diagnostic Pipeline")}</h3>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "16px" }}>
          {pipelineStages.map((stage) => (
            <div
              key={stage.step}
              style={{
                padding: "16px",
                borderRadius: "12px",
                background: "var(--hover-bg)",
                border: "1px solid var(--border)",
                borderTop: `3px solid ${stage.accent}`
              }}
            >
              <div style={{ fontSize: "0.75rem", fontWeight: 700, color: stage.accent, letterSpacing: "0.08em", marginBottom: "6px" }}>
                STAGE {stage.step}
              </div>
              <h4 style={{ margin: "0 0 8px 0", color: "var(--heading)", fontSize: "0.98rem" }}>{stage.title}</h4>
              <p style={{ margin: 0, fontSize: "0.86rem", color: "var(--muted)", lineHeight: 1.5 }}>{stage.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Supported Conditions & Classes */}
      <div className="card" style={{ marginBottom: "24px" }}>
        <h3 style={{ marginTop: 0, marginBottom: "16px" }}>{t("models.conditionsHeading", "Supported Conditions & Target Classes")}</h3>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: "14px" }}>
          {CONDITIONS.map((cond) => {
            const avgConf = modelAccuracy[cond.name];
            return (
              <div
                key={cond.name}
                style={{
                  padding: "16px",
                  borderRadius: "12px",
                  border: "1px solid var(--border)",
                  borderLeft: `4px solid ${cond.color}`,
                  background: "var(--hover-bg)"
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                  <strong style={{ fontSize: "1rem", color: "var(--heading)" }}>{cond.name}</strong>
                  {avgConf ? (
                    <span style={{ fontSize: "0.75rem", fontWeight: 600, color: cond.color }}>
                      Avg {(avgConf * 100).toFixed(1)}%
                    </span>
                  ) : null}
                </div>
                <div style={{ fontSize: "0.8rem", color: "var(--muted)", marginBottom: "10px" }}>
                  {cond.modality} · {cond.backbone}
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                  {cond.classes.map((cls) => (
                    <span
                      key={cls}
                      style={{
                        fontSize: "0.78rem",
                        fontWeight: 600,
                        padding: "3px 9px",
                        borderRadius: "999px",
                        background: "var(--badge-tag-bg)",
                        border: "1px solid var(--border)",
                        color: "var(--text)"
                      }}
                    >
                      {cls}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Quality Gates & Explainable AI */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "20px", marginBottom: "24px" }}>
        <div className="card">
          <h3 style={{ marginTop: 0, marginBottom: "14px" }}>{t("models.qualityGatesHeading", "Input Quality Gates")}</h3>
          <div style={{ display: "grid", gap: "12px" }}>
            {qualityGates.map((gate) => (
              <div
                key={gate.label}
                style={{
                  padding: "12px 14px",
                  borderRadius: "10px",
                  border: "1px solid var(--border)",
                  background: "var(--hover-bg)"
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px", gap: "8px" }}>
                  <strong style={{ fontSize: "0.9rem", color: "var(--heading)" }}>{gate.label}</strong>
                  <span style={{ fontSize: "0.76rem", fontWeight: 600, color: "var(--primary)", fontFamily: "monospace" }}>
                    {gate.rule}
                  </span>
                </div>
                <p style={{ margin: 0, fontSize: "0.84rem", color: "var(--muted)", lineHeight: 1.45 }}>{gate.detail}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <h3 style={{ marginTop: 0, marginBottom: "14px" }}>{t("models.xaiHeading", "Explainable AI (Grad-CAM layer4)")}</h3>
          <p style={{ margin: "0 0 12px 0", fontSize: "0.9rem", color: "var(--text)", lineHeight: 1.55 }}>
            {t(
              "models.xaiBody",
              "BioLens computes Gradient-weighted Class Activation Maps (Grad-CAM) from the final residual stage (layer4) of each ResNet-18 classifier. Output visualizations present a synchronized 3-panel view (Original Input | Activation Map | Clinical Overlay) so clinicians can verify whether the model attended to relevant cellular inclusions or pulmonary opacities."
            )}
          </p>
          <div
            style={{
              padding: "12px 14px",
              borderRadius: "10px",
              border: "1px solid rgba(217, 119, 6, 0.35)",
              background: "rgba(217, 119, 6, 0.08)",
              fontSize: "0.86rem",
              lineHeight: 1.5
            }}
          >
            <strong style={{ display: "block", marginBottom: "4px", color: "var(--warning)" }}>
              {t("models.disclaimerHeading", "Clinical Limitations & Decision-Support Disclaimer")}
            </strong>
            <span style={{ color: "var(--text)" }}>
              {t(
                "models.disclaimerBody",
                "BioLens is an AI-assisted screening and decision-support tool, not a standalone diagnostic device. Low or medium certainty outputs, atypical stain preparations, or poor-quality captures require manual review by a qualified pathologist or radiologist."
              )}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
