import React, { useState, useEffect, useCallback } from "react";
import { api, resolveServerUrl, getApiBaseUrl } from "../api/client";
import { compressImage } from "../utils/imageCompressor";
import { useLanguage } from "../utils/i18n";
import { SAMPLE_BLOOD_TESTS, createSampleFile } from "../utils/sampleImages";
import GradCamViewer from "../components/GradCamViewer";
import FlipTestPanel from "../components/FlipTestPanel";
import ServerSettingsModal from "../components/ServerSettingsModal";

// ── Inline SVG Icons (Clinical Teal / Emerald System) ────────────────────────
function TestIcon({ type, color = "currentColor", size = 18 }) {
  if (type === "anemia") {
    return (
      <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} fill="none" viewBox="0 0 24 24" stroke={color} strokeWidth="1.9">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 2.75c-2.8 4.1-6.5 7.95-6.5 11.75a6.5 6.5 0 0 0 13 0c0-3.8-3.7-7.65-6.5-11.75Z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M9.5 15.5a2.5 2.5 0 0 0 2.5 2.5" />
      </svg>
    );
  }
  if (type === "malaria") {
    return (
      <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} fill="none" viewBox="0 0 24 24" stroke={color} strokeWidth="1.9">
        <circle cx="12" cy="12" r="7.5" />
        <circle cx="10.2" cy="11.5" r="2.6" />
        <circle cx="14.5" cy="9.2" r="1.1" fill={color} stroke="none" />
      </svg>
    );
  }
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} fill="none" viewBox="0 0 24 24" stroke={color} strokeWidth="1.9">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 3h6m-5 0v5.25L5.2 16.4A2.25 2.25 0 0 0 7.12 19.75h9.76a2.25 2.25 0 0 0 1.92-3.35L14 8.25V3" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 14.5h9" />
    </svg>
  );
}

function CameraIcon({ size = 16 }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 0 1 5.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 0 0-1.134-.175 2.31 2.31 0 0 1-1.64-1.055l-.822-1.316a2.192 2.192 0 0 0-1.736-1.039 48.774 48.774 0 0 0-5.232 0 2.192 2.192 0 0 0-1.736 1.039l-.821 1.316Z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0ZM18.75 10.5h.008v.008h-.008V10.5Z" />
    </svg>
  );
}

function SparkleBeakerIcon({ size = 15 }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 3.104v5.714a2.25 2.25 0 0 1-.659 1.591L5 14.5M9.75 3.104c-.251.023-.501.05-.75.082m.75-.082a24.301 24.301 0 0 1 4.5 0m0 0v5.714c0 .597.237 1.17.659 1.591L19.8 15.3M14.25 3.104c.251.023.501.05.75.082M19.8 15.3l-1.57.393A9.065 9.065 0 0 1 12 15a9.065 9.065 0 0 0-6.23-.693L5 14.5m14.8.8 1.402 1.402c1.232 1.232.65 3.318-1.067 3.611A48.309 48.309 0 0 1 12 21c-2.773 0-5.491-.235-8.135-.687-1.718-.293-2.3-2.379-1.067-3.61L5 14.5" />
    </svg>
  );
}

function ClinicalWarningBanner({ certainty, t }) {
  if (certainty !== "Low" && certainty !== "Medium") return null;
  const isLow = certainty === "Low";

  return (
    <div
      role="alert"
      style={{
        display: "flex",
        alignItems: "flex-start",
        gap: "12px",
        padding: "14px 16px",
        borderRadius: "10px",
        marginBottom: "16px",
        background: isLow ? "rgba(220, 38, 38, 0.1)" : "rgba(217, 119, 6, 0.12)",
        border: `1px solid ${isLow ? "rgba(220, 38, 38, 0.4)" : "rgba(217, 119, 6, 0.45)"}`,
        color: "var(--heading)",
      }}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="22"
        height="22"
        fill="none"
        viewBox="0 0 24 24"
        stroke={isLow ? "var(--danger, #dc2626)" : "var(--warning, #d97706)"}
        strokeWidth="2"
        style={{ flexShrink: 0, marginTop: "1px" }}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z"
        />
      </svg>
      <div style={{ flex: 1 }}>
        <p style={{ margin: "0 0 4px 0", fontWeight: 700, fontSize: "0.95rem", color: isLow ? "var(--danger, #dc2626)" : "var(--warning, #d97706)" }}>
          {t("upload.lowCertaintyTitle", "Inconclusive / Manual Pathologist Review Recommended")}
        </p>
        <p style={{ margin: 0, fontSize: "0.85rem", color: "var(--text)", lineHeight: 1.45 }}>
          {t(
            "upload.lowCertaintyDesc",
            `Model certainty is ${certainty}. Please verify slide focus, staining quality, and confirm findings with a qualified hematologist/pathologist before clinical action.`
          )}
        </p>
      </div>
    </div>
  );
}

// ── constants ────────────────────────────────────────────────────────────────
const TESTS = [
  {
    key: "anemia",
    label: "Anemia",
    desc: "RBC morphology analysis",
    accent: "#dc2626",
    fieldName: "anemia_image",
  },
  {
    key: "malaria",
    label: "Malaria",
    desc: "Parasite detection",
    accent: "#d97706",
    fieldName: "malaria_image",
  },
  {
    key: "leukemia",
    label: "Leukemia",
    desc: "WBC blast cell analysis",
    accent: "#0891b2",
    fieldName: "leukemia_image",
  },
];

const LOADING_MESSAGES_SINGLE = [
  "Uploading microscopic smear to pipeline...",
  "Validating cell aspect ratios and colors...",
  "Evaluating structures via Blood Ensemble Model...",
  "Performing automatic multi-disease classification...",
  "Synthesizing Grad-CAM explainability map...",
  "Generating final medical PDF report...",
];

const LOADING_MESSAGES_COMP = [
  "Uploading blood smear images...",
  "Running Blood Ensemble Model on each slide...",
  "Generating Grad-CAM heatmaps...",
  "Compiling comprehensive hematology findings...",
  "Building combined diagnostic PDF report...",
  "Finalising your Comprehensive Blood Panel...",
];

// ── helpers ──────────────────────────────────────────────────────────────────
const formatFileSize = (bytes) => {
  if (!bytes) return "";
  const kb = bytes / 1024;
  return kb < 1024 ? `${kb.toFixed(1)} KB` : `${(kb / 1024).toFixed(1)} MB`;
};

const getBarColor = (className = "") => {
  const c = className.toLowerCase();
  if (c.includes("normal") || c.includes("uninfected") || c.includes("benign"))
    return "var(--success)";
  if (
    c.includes("parasitized") ||
    c.includes("anemic") ||
    c.includes("pro") ||
    c.includes("early")
  )
    return "var(--danger)";
  return "var(--warning)";
};

const getRiskColor = (risk = "") => {
  if (risk.includes("High")) return "var(--danger)";
  if (risk.includes("Moderate")) return "var(--warning)";
  if (risk.includes("Review")) return "#0891b2";
  return "var(--success)";
};

// ── SlotUploader sub-component ───────────────────────────────────────────────
function SlotUploader({ test, slotState, onFileSet, onClear, t }) {
  const { file, previewUrl, compressing, compressionInfo } = slotState;
  const [dragActive, setDragActive] = useState(false);
  const [loadingSample, setLoadingSample] = useState(false);
  const inputId = `file-select-${test.key}`;
  const cameraId = `camera-select-${test.key}`;

  const processFile = useCallback(
    async (selectedFile) => {
      const preview = URL.createObjectURL(selectedFile);
      onFileSet(test.key, {
        file: selectedFile,
        previewUrl: preview,
        compressing: false,
        compressionInfo: null,
        compressedFile: null,
      });

      if (selectedFile.size > 200 * 1024) {
        onFileSet(test.key, (prev) => ({ ...prev, compressing: true }));
        try {
          const compressed = await compressImage(selectedFile);
          onFileSet(test.key, (prev) => ({
            ...prev,
            compressing: false,
            compressedFile: compressed,
            compressionInfo: {
              originalSize: selectedFile.size,
              compressedSize: compressed.size,
            },
          }));
        } catch {
          onFileSet(test.key, (prev) => ({ ...prev, compressing: false }));
        }
      }
    },
    [test.key, onFileSet]
  );

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(e.type === "dragenter" || e.type === "dragover");
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const f = e.dataTransfer.files?.[0];
    if (f) processFile(f);
  };

  const handleChange = (e) => {
    const f = e.target.files?.[0];
    if (f) processFile(f);
  };

  const handleSampleClick = async (e) => {
    e.stopPropagation();
    if (loadingSample) return;
    setLoadingSample(true);
    try {
      const sampleFile = await createSampleFile(test.key);
      await processFile(sampleFile);
    } finally {
      setLoadingSample(false);
    }
  };

  return (
    <div className="slot-card" style={{ "--slot-accent": test.accent }}>
      <div className="slot-header">
        <span
          className="slot-emoji"
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            width: "34px",
            height: "34px",
            borderRadius: "8px",
            background: `${test.accent}18`,
            border: `1px solid ${test.accent}38`,
          }}
        >
          <TestIcon type={test.key} color={test.accent} size={18} />
        </span>
        <div>
          <p className="slot-title">{test.label} {t("screening", "Screening")}</p>
          <p className="slot-desc">{test.desc}</p>
        </div>
      </div>

      {!file ? (
        <div style={{ display: "grid", gap: "8px" }}>
          <div
            className={`drop-zone drop-zone--compact ${dragActive ? "dragover" : ""}`}
            onDragEnter={handleDrag}
            onDragOver={handleDrag}
            onDragLeave={handleDrag}
            onDrop={handleDrop}
            onClick={() => document.getElementById(inputId).click()}
            style={{ "--dz-accent": test.accent }}
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
            </svg>
            <p className="dz-label">
              {t("drop_or_browse", "Drop image or")}{" "}
              <span style={{ color: test.accent }}>{t("browse", "browse")}</span>
            </p>
            <input
              id={inputId}
              type="file"
              accept=".jpg,.jpeg,.png"
              onChange={handleChange}
              style={{ display: "none" }}
            />
          </div>

          <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={() => document.getElementById(cameraId).click()}
              style={{
                flex: 1,
                minHeight: "38px",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
                padding: "6px 10px",
                borderRadius: "8px",
                border: "1px solid var(--border)",
                background: "var(--input-bg)",
                color: "var(--heading)",
                fontSize: "0.78rem",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              <CameraIcon size={14} />
              <span>{t("camera_capture", "Camera")}</span>
            </button>
            <input
              id={cameraId}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleChange}
              style={{ display: "none" }}
            />
            <button
              type="button"
              onClick={handleSampleClick}
              disabled={loadingSample}
              style={{
                flex: 1,
                minHeight: "38px",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
                padding: "6px 10px",
                borderRadius: "8px",
                border: `1px solid ${test.accent}44`,
                background: `${test.accent}14`,
                color: test.accent,
                fontSize: "0.78rem",
                fontWeight: 600,
                cursor: loadingSample ? "wait" : "pointer",
              }}
            >
              <SparkleBeakerIcon size={14} />
              <span>{loadingSample ? t("common.loading", "Loading...") : t("try_sample", "Try Sample")}</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="slot-preview">
          <img src={previewUrl} alt="Preview" className="slot-thumb" />
          <div className="slot-meta">
            <p className="slot-filename">{file.name}</p>
            {compressing ? (
              <p className="slot-status compressing" style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182" />
                </svg>
                {t("compressing", "Compressing...")}
              </p>
            ) : compressionInfo ? (
              <p className="slot-status compressed" style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                </svg>
                {formatFileSize(compressionInfo.originalSize)} → {formatFileSize(compressionInfo.compressedSize)}
                {" "}({Math.round((1 - compressionInfo.compressedSize / compressionInfo.originalSize) * 100)}% smaller)
              </p>
            ) : (
              <p className="slot-status">{formatFileSize(file.size)}</p>
            )}
          </div>
          <button
            type="button"
            className="slot-clear-btn"
            onClick={() => onClear(test.key)}
            title={t("remove_image", "Remove image")}
            aria-label={t("remove_image", "Remove image")}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
}

// ── FindingPanel sub-component (comprehensive results) ────────────────────────
function FindingPanel({ finding, index, t }) {
  const [open, setOpen] = useState(true);
  const accentMap = { Anemia: "#dc2626", Malaria: "#d97706", Leukemia: "#0891b2" };
  const accent = accentMap[finding.test_label] || "var(--primary)";

  return (
    <div className="finding-panel" style={{ "--fp-accent": accent }}>
      <button
        type="button"
        className="finding-panel__header"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
      >
        <span className="finding-panel__label">
          {t("panel", "Panel")} {index + 1}: {finding.test_label} {t("screening", "Screening")}
        </span>
        <span
          className="finding-panel__badge"
          style={{
            background: `${getBarColor(finding.predicted_class)}22`,
            color: getBarColor(finding.predicted_class),
            border: `1px solid ${getBarColor(finding.predicted_class)}44`,
          }}
        >
          {finding.predicted_class}
        </span>
        <svg
          className={`finding-panel__chevron ${open ? "open" : ""}`}
          xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="m19 9-7 7-7-7" />
        </svg>
      </button>

      {open && (
        <div className="finding-panel__body">
          <ClinicalWarningBanner certainty={finding.certainty} t={t} />

          <div className="finding-meta-grid">
            <div className="finding-meta-item">
              <span className="fmi-label">{t("disease", "Disease")}</span>
              <span className="fmi-value">{finding.predicted_disease}</span>
            </div>
            <div className="finding-meta-item">
              <span className="fmi-label">{t("common.confidence", "Confidence")}</span>
              <span className="fmi-value">{(finding.confidence * 100).toFixed(2)}%</span>
            </div>
            <div className="finding-meta-item">
              <span className="fmi-label">{t("common.certainty", "Diagnostic Certainty")}</span>
              <span className="fmi-value">{finding.certainty}</span>
            </div>
            <div className="finding-meta-item">
              <span className="fmi-label">{t("common.riskLevel", "Risk Level")}</span>
              <span className="fmi-value" style={{ color: getRiskColor(finding.risk_level), fontWeight: 700 }}>
                {finding.risk_level}
              </span>
            </div>
          </div>

          {finding.probabilities && Object.keys(finding.probabilities).length > 0 && (
            <div className="prob-breakdown">
              {Object.entries(finding.probabilities).map(([cls, score]) => (
                <div key={cls} className="prob-row">
                  <span className="prob-label">{cls}</span>
                  <div className="prob-bar-wrap">
                    <div
                      className="prob-bar-fill"
                      style={{ width: `${score * 100}%`, background: getBarColor(cls) }}
                    />
                  </div>
                  <span className="prob-pct">{(score * 100).toFixed(1)}%</span>
                </div>
              ))}
            </div>
          )}

          {finding.heatmap_url && (
            <div style={{ marginTop: "14px" }}>
              <GradCamViewer
                src={resolveServerUrl(finding.heatmap_url)}
                alt={`${finding.test_label} Grad-CAM Heatmap`}
                filename={`gradcam-${(finding.test_label || "blood").toLowerCase()}.png`}
                compact
                focusRegions={finding.focus_regions || []}
              />
            </div>
          )}

          <FlipTestPanel
            finding={finding}
            originalConfidence={finding.confidence}
            originalClass={finding.predicted_class}
            t={t}
          />

          {finding.suggestion && (
            <p className="finding-suggestion">{finding.suggestion}</p>
          )}
        </div>
      )}
    </div>
  );
}

// ── Main Page Component ───────────────────────────────────────────────────────
export default function UploadPage() {
  const { t } = useLanguage();

  // ── Shared state ──────────────────────────────────────────────────────────
  const [mode, setMode] = useState("single"); // "single" | "comprehensive"
  const [patientName, setPatientName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState("Processing...");
  const [error, setError] = useState("");
  const [showServerModal, setShowServerModal] = useState(false);

  // ── Single-test state ─────────────────────────────────────────────────────
  const [file, setFile] = useState(null);
  const [compressedFile, setCompressedFile] = useState(null);
  const [compressionInfo, setCompressionInfo] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [compressing, setCompressing] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [singleResult, setSingleResult] = useState(null);
  const [loadingSampleId, setLoadingSampleId] = useState("");

  // ── Comprehensive-panel state ─────────────────────────────────────────────
  const [selectedTests, setSelectedTests] = useState(new Set(["anemia"]));
  const initialSlot = { file: null, previewUrl: "", compressing: false, compressionInfo: null, compressedFile: null };
  const [slots, setSlots] = useState({ anemia: { ...initialSlot }, malaria: { ...initialSlot }, leukemia: { ...initialSlot } });
  const [compResult, setCompResult] = useState(null);
  const [fillingAllSamples, setFillingAllSamples] = useState(false);

  // ── Loading message rotator ───────────────────────────────────────────────
  useEffect(() => {
    let interval;
    if (loading) {
      const messages = mode === "comprehensive" ? LOADING_MESSAGES_COMP : LOADING_MESSAGES_SINGLE;
      let i = 0;
      setLoadingMessage(messages[0]);
      interval = setInterval(() => {
        i = (i + 1) % messages.length;
        setLoadingMessage(messages[i]);
      }, 1400);
    }
    return () => clearInterval(interval);
  }, [loading, mode]);

  // ── Single-test helpers ───────────────────────────────────────────────────
  const processSingleFile = async (selectedFile) => {
    setFile(selectedFile);
    setPreviewUrl(URL.createObjectURL(selectedFile));
    setCompressionInfo(null);
    setCompressedFile(null);
    setError("");
    if (selectedFile.size > 200 * 1024) {
      setCompressing(true);
      try {
        const compressed = await compressImage(selectedFile);
        setCompressedFile(compressed);
        setCompressionInfo({ originalSize: selectedFile.size, compressedSize: compressed.size });
      } catch { setCompressedFile(null); }
      finally { setCompressing(false); }
    }
  };

  const handleLoadSingleSample = async (sample) => {
    if (loadingSampleId) return;
    setLoadingSampleId(sample.id);
    try {
      const sampleFile = await createSampleFile(sample);
      await processSingleFile(sampleFile);
    } catch {
      setError("Could not generate sample smear image.");
    } finally {
      setLoadingSampleId("");
    }
  };

  const handleSingleDrag = (e) => {
    e.preventDefault(); e.stopPropagation();
    setDragActive(e.type === "dragenter" || e.type === "dragover");
  };
  const handleSingleDrop = (e) => {
    e.preventDefault(); e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files?.[0]) processSingleFile(e.dataTransfer.files[0]);
  };
  const clearSingle = () => { setFile(null); setCompressedFile(null); setCompressionInfo(null); setPreviewUrl(""); setSingleResult(null); setError(""); };

  // ── Comprehensive helpers ─────────────────────────────────────────────────
  const toggleTest = (key) => {
    setSelectedTests((prev) => {
      const next = new Set(prev);
      if (next.has(key)) { if (next.size > 1) next.delete(key); }
      else next.add(key);
      return next;
    });
  };

  const setSlotFile = useCallback((key, updater) => {
    setSlots((prev) => ({
      ...prev,
      [key]: typeof updater === "function" ? updater(prev[key]) : updater,
    }));
  }, []);

  const clearSlot = useCallback((key) => {
    setSlots((prev) => ({ ...prev, [key]: { ...initialSlot } }));
  }, []);

  const handleFillSelectedSamples = async () => {
    if (fillingAllSamples) return;
    setFillingAllSamples(true);
    try {
      const keys = Array.from(selectedTests);
      for (const key of keys) {
        const sampleFile = await createSampleFile(key);
        const preview = URL.createObjectURL(sampleFile);
        setSlotFile(key, {
          file: sampleFile,
          previewUrl: preview,
          compressing: false,
          compressionInfo: null,
          compressedFile: null,
        });
      }
    } finally {
      setFillingAllSamples(false);
    }
  };

  // ── Submit handlers ───────────────────────────────────────────────────────
  const onSubmitSingle = async (e) => {
    e.preventDefault();
    if (!file) return;

    if (phoneNumber && phoneNumber.trim()) {
      const cleanPhone = phoneNumber.trim();
      if (!/^01\d{9}$/.test(cleanPhone)) {
        setError("Invalid phone number! It must start with '01' and be exactly 11 digits (e.g. 01712345678).");
        return;
      }
    }

    setLoading(true); setError(""); setSingleResult(null);
    try {
      const uploadFile = compressedFile || file;
      const fd = new FormData();
      fd.append("file", uploadFile, uploadFile.name || "image.jpg");
      fd.append("patient_name", patientName || "User");
      fd.append("phone_number", phoneNumber || "");
      fd.append("disease_key", "blood");
      const res = await api.post("/predict/analyze", fd);
      setSingleResult(res.data);
    } catch (err) {
      const detail = err?.response?.data?.detail;
      let msg = "Prediction failed.";
      if (typeof detail === "string") msg = detail;
      else if (detail?.error || detail?.message) msg = detail.error || detail.message;
      else if (err?.message === "Network Error" || !err?.response) {
        msg = `Network Error: Could not connect to backend server at "${getApiBaseUrl()}". Please verify your internet connection or check Server API settings.`;
      } else if (err?.message) msg = err.message;
      setError(msg);
    } finally { setLoading(false); }
  };

  const onSubmitComprehensive = async (e) => {
    e.preventDefault();

    if (phoneNumber && phoneNumber.trim()) {
      const cleanPhone = phoneNumber.trim();
      if (!/^01\d{9}$/.test(cleanPhone)) {
        setError("Invalid phone number! It must start with '01' and be exactly 11 digits (e.g. 01712345678).");
        return;
      }
    }

    const activeTests = TESTS.filter((tItem) => selectedTests.has(tItem.key));
    const missingFiles = activeTests.filter((tItem) => !slots[tItem.key].file);
    if (missingFiles.length > 0) {
      setError(`Please upload an image for: ${missingFiles.map((tItem) => tItem.label).join(", ")}`);
      return;
    }
    setLoading(true); setError(""); setCompResult(null);
    try {
      const fd = new FormData();
      fd.append("patient_name", patientName || "User");
      fd.append("phone_number", phoneNumber || "");
      activeTests.forEach((tItem) => {
        const slotData = slots[tItem.key];
        const uploadFile = slotData.compressedFile || slotData.file;
        fd.append(tItem.fieldName, uploadFile, uploadFile.name || "image.jpg");
      });
      const res = await api.post("/predict/analyze-comprehensive", fd);
      setCompResult(res.data);
    } catch (err) {
      const detail = err?.response?.data?.detail;
      let msg = "Analysis failed.";
      if (typeof detail === "string") msg = detail;
      else if (detail?.error || detail?.message) msg = detail.error || detail.message;
      else if (err?.message === "Network Error" || !err?.response) {
        msg = `Network Error: Could not connect to backend server at "${getApiBaseUrl()}". Please verify your internet connection or check Server API settings.`;
      } else if (err?.message) msg = err.message;
      setError(msg);
    } finally { setLoading(false); }
  };

  // ── Render ────────────────────────────────────────────────────────────────
  const anySlotCompressing = TESTS.some((tItem) => selectedTests.has(tItem.key) && slots[tItem.key].compressing);
  const selectedTestsArray = TESTS.filter((tItem) => selectedTests.has(tItem.key));
  const allSlotsReady = selectedTestsArray.every((tItem) => !!slots[tItem.key].file);

  const resolveUrl = (url) => resolveServerUrl(url);

  const compNeedsReview = compResult?.findings?.some(
    (f) => f.certainty === "Low" || f.certainty === "Medium"
  );

  return (
    <div className="page">
      <div className="page-header">
        <h2>{t("upload.title", "Blood Smear Analysis")}</h2>
        <p>{t("upload.subtitle", "Upload a peripheral blood smear microscopy image for automated screening & Grad-CAM explainability")}</p>
      </div>

      {/* ── Active Server Connection Status ── */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "8px",
          marginBottom: "16px",
          padding: "10px 14px",
          background: "var(--card)",
          borderRadius: "10px",
          border: "1px solid var(--border)",
          fontSize: "0.85rem",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px", minWidth: 0 }}>
          <span style={{ display: "inline-block", width: "9px", height: "9px", borderRadius: "50%", background: "#059669", flexShrink: 0 }} />
          <span style={{ color: "var(--muted)", flexShrink: 0 }}>{t("active_server", "Active Server:")}</span>
          <code style={{ color: "var(--primary)", wordBreak: "break-all", fontSize: "0.8rem" }}>{getApiBaseUrl()}</code>
        </div>
        <button
          type="button"
          onClick={() => setShowServerModal(true)}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            background: "transparent",
            border: "1px solid var(--border)",
            borderRadius: "6px",
            color: "var(--heading)",
            padding: "6px 10px",
            fontSize: "0.8rem",
            cursor: "pointer",
            fontWeight: 600,
          }}
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M10.343 3.94c.09-.542.56-.94 1.11-.94h1.093c.55 0 1.02.398 1.11.94l.149.894c.07.424.384.764.78.93.398.164.855.142 1.205-.108l.737-.527a1.125 1.125 0 0 1 1.45.12l.773.774c.39.389.44 1.002.12 1.45l-.527.737c-.25.35-.272.806-.107 1.204.165.397.505.71.93.78l.893.15c.543.09.94.559.94 1.109v1.094c0 .55-.397 1.02-.94 1.11l-.894.149c-.424.07-.764.383-.929.78-.165.398-.143.854.107 1.204l.527.738c.32.447.269 1.06-.12 1.45l-.774.773a1.125 1.125 0 0 1-1.449.12l-.738-.527c-.35-.25-.806-.272-1.203-.107-.398.165-.71.505-.781.929l-.149.894c-.09.542-.56.94-1.11.94h-1.094c-.55 0-1.019-.398-1.11-.94l-.148-.894c-.071-.424-.384-.764-.781-.93-.398-.164-.854-.142-1.204.108l-.738.527c-.447.32-1.06.269-1.45-.12l-.773-.774a1.125 1.125 0 0 1-.12-1.45l.527-.737c.25-.35.272-.806.108-1.204-.165-.397-.506-.71-.93-.78l-.894-.15c-.542-.09-.94-.56-.94-1.109v-1.094c0-.55.398-1.02.94-1.11l.894-.149c.424-.07.765-.383.93-.78.165-.398.143-.854-.108-1.204l-.526-.738a1.125 1.125 0 0 1 .12-1.45l.773-.773a1.125 1.125 0 0 1 1.45-.12l.737.527c.35.25.807.272 1.204.107.397-.165.71-.505.78-.929l.15-.894Z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
          </svg>
          {t("change_server", "Change Server")}
        </button>
      </div>

      {/* ── Mode Toggle ─────────────────────────────────────────────────── */}
      <div className="mode-toggle" role="group" aria-label={t("analysis_mode", "Analysis mode")}>
        <button
          id="mode-single"
          type="button"
          className={`mode-toggle__btn ${mode === "single" ? "active" : ""}`}
          onClick={() => { setMode("single"); setError(""); setSingleResult(null); setCompResult(null); }}
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 0 0 2.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 0 0-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 0 0 .75-.75 2.25 2.25 0 0 0-.1-.664m-5.8 0A2.251 2.251 0 0 1 13.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25Z" />
          </svg>
          {t("upload.singleMode", "Single Test")}
        </button>
        <button
          id="mode-comprehensive"
          type="button"
          className={`mode-toggle__btn ${mode === "comprehensive" ? "active" : ""}`}
          onClick={() => { setMode("comprehensive"); setError(""); setSingleResult(null); setCompResult(null); }}
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 12h16.5m-16.5 3.75h16.5M3.75 19.5h16.5M5.625 4.5h12.75a1.875 1.875 0 0 1 0 3.75H5.625a1.875 1.875 0 0 1 0-3.75Z" />
          </svg>
          {t("upload.panelMode", "Comprehensive Panel")}
        </button>
      </div>

      {/* ── Patient Info (shared) ────────────────────────────────────────── */}
      <div className="card" style={{ marginTop: "20px" }}>
        <form onSubmit={mode === "single" ? onSubmitSingle : onSubmitComprehensive} className="upload-form">

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "16px" }}>
            <label>
              {t("common.patientName", "Patient Name")}
              <input value={patientName} onChange={(e) => setPatientName(e.target.value)} placeholder={t("patient_name_placeholder", "Enter patient name")} />
            </label>
            <label>
              {t("common.patientPhone", "Phone Number")} (01XXXXXXXXX)
              <input
                type="tel"
                value={phoneNumber}
                maxLength={11}
                onChange={(e) => {
                  const digitsOnly = e.target.value.replace(/\D/g, "").slice(0, 11);
                  setPhoneNumber(digitsOnly);
                  if (error && error.includes("phone number")) setError("");
                }}
                placeholder="01XXXXXXXXX"
              />
            </label>
          </div>

          {/* ── SINGLE TEST MODE ──────────────────────────────────────────── */}
          {mode === "single" && (
            <div style={{ display: "grid", gap: "12px" }}>
              {/* 1-Click Sample Smear Bar */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: "10px",
                  padding: "10px 12px",
                  borderRadius: "10px",
                  background: "var(--hover-bg, rgba(8, 145, 178, 0.06))",
                  border: "1px solid var(--border)",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "0.84rem", fontWeight: 600, color: "var(--heading)" }}>
                  <SparkleBeakerIcon size={16} />
                  <span>{t("upload.trySample", "Try Sample Smear")}:</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                  {SAMPLE_BLOOD_TESTS.map((sample) => (
                    <button
                      key={sample.id}
                      type="button"
                      onClick={() => handleLoadSingleSample(sample)}
                      disabled={!!loadingSampleId}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                        minHeight: "36px",
                        padding: "6px 12px",
                        borderRadius: "8px",
                        border: `1px solid ${sample.accent}44`,
                        background: `${sample.accent}14`,
                        color: "var(--heading)",
                        fontSize: "0.8rem",
                        fontWeight: 600,
                        cursor: loadingSampleId === sample.id ? "wait" : "pointer",
                      }}
                    >
                      <TestIcon type={sample.testKey} color={sample.accent} size={15} />
                      <span>{loadingSampleId === sample.id ? t("common.loading", "Loading...") : sample.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "8px" }}>
                <span style={{ fontWeight: 600, fontSize: "0.9rem", color: "var(--label-color)" }}>
                  {t("slide_smear_image", "Slide Smear Image")}
                </span>
                <button
                  type="button"
                  onClick={() => document.getElementById("camera-select-single").click()}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    minHeight: "38px",
                    padding: "6px 12px",
                    borderRadius: "8px",
                    border: "1px solid var(--border)",
                    background: "var(--input-bg)",
                    color: "var(--heading)",
                    fontSize: "0.82rem",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  <CameraIcon size={15} />
                  <span>{t("upload.captureCamera", "Use Microscope Camera")}</span>
                </button>
                <input
                  id="camera-select-single"
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) processSingleFile(f);
                  }}
                  style={{ display: "none" }}
                />
              </div>

              {!file ? (
                <div
                  className={`drop-zone ${dragActive ? "dragover" : ""}`}
                  onDragEnter={handleSingleDrag}
                  onDragOver={handleSingleDrag}
                  onDragLeave={handleSingleDrag}
                  onDrop={handleSingleDrop}
                  onClick={() => document.getElementById("file-select-single").click()}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                  </svg>
                  <div>
                    <p style={{ margin: "0 0 4px 0", fontWeight: 700, color: "var(--heading)" }}>
                      {t("upload.dropHint", "Drop microscopy image here or click to browse")}
                    </p>
                    <p style={{ margin: 0, fontSize: "0.85rem", color: "var(--muted)" }}>
                      {t("click_to_browse", "or click to browse (JPG, PNG)")}
                    </p>
                  </div>
                  <input id="file-select-single" type="file" accept=".jpg,.jpeg,.png" onChange={(e) => { const f = e.target.files?.[0]; if (f) processSingleFile(f); }} style={{ display: "none" }} />
                </div>
              ) : (
                <div className="card" style={{ background: "var(--hover-bg)", padding: "16px", display: "flex", alignItems: "center", gap: "16px", border: "1px dashed var(--border)" }}>
                  {previewUrl && <img src={previewUrl} alt="Preview" style={{ width: "80px", height: "80px", objectFit: "cover", borderRadius: "10px", border: "1px solid var(--border)" }} />}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ margin: "0 0 4px 0", fontWeight: 600, color: "var(--heading)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{file.name}</p>
                    {compressing ? (
                      <p style={{ margin: 0, fontSize: "0.8rem", color: "var(--accent)", display: "flex", alignItems: "center", gap: "6px" }}>
                        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182" />
                        </svg>
                        {t("compressing_image", "Compressing image...")}
                      </p>
                    ) : compressionInfo ? (
                      <p style={{ margin: 0, fontSize: "0.8rem", color: "var(--success)", display: "flex", alignItems: "center", gap: "6px" }}>
                        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                          <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                        </svg>
                        {formatFileSize(compressionInfo.originalSize)} → {formatFileSize(compressionInfo.compressedSize)}{" "}
                        ({Math.round((1 - compressionInfo.compressedSize / compressionInfo.originalSize) * 100)}% smaller)
                      </p>
                    ) : (
                      <p style={{ margin: 0, fontSize: "0.8rem", color: "var(--muted)" }}>Size: {formatFileSize(file.size)}</p>
                    )}
                  </div>
                  <button type="button" className="primary-btn" onClick={clearSingle} style={{ padding: "8px 12px", background: "rgba(239,68,68,0.1)", color: "var(--danger)", border: "1px solid rgba(239,68,68,0.2)", fontSize: "0.85rem" }}>
                    {t("change", "Change")}
                  </button>
                </div>
              )}
              <button className="primary-btn" disabled={loading || compressing || !file} style={{ marginTop: "4px", minHeight: "44px" }}>
                {compressing ? t("compressing", "Compressing...") : loading ? t("upload.analyzing", "Analyzing smear...") : t("upload.analyzeBtn", "Run Blood Smear Analysis")}
              </button>
            </div>
          )}

          {/* ── COMPREHENSIVE PANEL MODE ──────────────────────────────────── */}
          {mode === "comprehensive" && (
            <div style={{ display: "grid", gap: "20px" }}>

              {/* Test selection chips */}
              <div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "8px" }}>
                  <span className="upload-form-label">{t("select_tests", "Select Tests to Conduct")}</span>
                  <button
                    type="button"
                    onClick={handleFillSelectedSamples}
                    disabled={fillingAllSamples}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      minHeight: "36px",
                      padding: "6px 12px",
                      borderRadius: "8px",
                      border: "1px solid var(--border)",
                      background: "var(--hover-bg)",
                      color: "var(--primary)",
                      fontSize: "0.8rem",
                      fontWeight: 600,
                      cursor: fillingAllSamples ? "wait" : "pointer",
                    }}
                  >
                    <SparkleBeakerIcon size={14} />
                    <span>{fillingAllSamples ? t("loading", "Loading...") : t("fill_selected_samples", "Fill Selected with Sample Smears")}</span>
                  </button>
                </div>
                <p style={{ margin: "4px 0 12px", fontSize: "0.85rem", color: "var(--muted)" }}>
                  {t("select_tests_desc", "Select one or more diseases to screen for. Upload one smear image per selected test.")}
                </p>
                <div className="test-chips">
                  {TESTS.map((tItem) => (
                    <button
                      key={tItem.key}
                      id={`chip-${tItem.key}`}
                      type="button"
                      className={`test-chip ${selectedTests.has(tItem.key) ? "active" : ""}`}
                      style={{ "--chip-accent": tItem.accent }}
                      onClick={() => toggleTest(tItem.key)}
                    >
                      <span className="test-chip__check">
                        {selectedTests.has(tItem.key) ? (
                          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3">
                            <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                          </svg>
                        ) : null}
                      </span>
                      <span className="test-chip__emoji" style={{ display: "inline-flex", alignItems: "center" }}>
                        <TestIcon type={tItem.key} color={tItem.accent} size={18} />
                      </span>
                      <div className="test-chip__text">
                        <span className="test-chip__name">{tItem.label}</span>
                        <span className="test-chip__desc">{tItem.desc}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Upload slots — one per selected test */}
              <div>
                <span className="upload-form-label">
                  {t("upload_smear_images", "Upload Smear Images")}
                  <span className="upload-form-sublabel"> — {selectedTests.size} test{selectedTests.size > 1 ? "s" : ""} selected</span>
                </span>
                <div className="test-slots-grid" style={{ "--slot-count": selectedTests.size }}>
                  {TESTS.filter((tItem) => selectedTests.has(tItem.key)).map((tItem) => (
                    <SlotUploader
                      key={tItem.key}
                      test={tItem}
                      slotState={slots[tItem.key]}
                      onFileSet={setSlotFile}
                      onClear={clearSlot}
                      t={t}
                    />
                  ))}
                </div>
              </div>

              <button
                className="primary-btn"
                disabled={loading || anySlotCompressing || !allSlotsReady}
                style={{ marginTop: "4px", minHeight: "44px" }}
              >
                {anySlotCompressing
                  ? t("compressing_images", "Compressing images...")
                  : loading
                  ? t("running_comp_analysis", "Running Comprehensive Analysis...")
                  : `Submit ${selectedTests.size} Test${selectedTests.size > 1 ? "s" : ""} for Analysis`}
              </button>
            </div>
          )}
        </form>
      </div>

      {/* ── Loading state ─────────────────────────────────────────────────── */}
      {loading && (
        <div className="card loader-wrap" style={{ marginTop: "24px", animation: "fadeUp 0.3s ease-out" }}>
          <div className="spinner-glow" />
          <div className="loading-text">{loadingMessage}</div>
        </div>
      )}

      {/* ── Error ─────────────────────────────────────────────────────────── */}
      {error && <div className="error-box">{error}</div>}

      {/* ── Single Test Result ────────────────────────────────────────────── */}
      {singleResult && !loading && (
        <div style={{ marginTop: "24px" }}>
          <ClinicalWarningBanner certainty={singleResult.certainty} t={t} />

          <div className="result-grid">
            <div className="card" style={{ borderLeft: `4px solid ${getBarColor(singleResult.predicted_class)}` }}>
              <h3 style={{ margin: "0 0 16px 0", color: "var(--heading)" }}>{t("diagnostic_finding", "Diagnostic Finding")}</h3>
              <p style={{ margin: "0 0 8px 0" }}><strong>{t("disease", "Disease")}:</strong> {singleResult.predicted_disease}</p>
              <p style={{ margin: "0 0 8px 0" }}>
                <strong>{t("result_class", "Result Class")}:</strong>{" "}
                <span style={{ color: getBarColor(singleResult.predicted_class), fontWeight: "bold" }}>
                  {singleResult.predicted_class}
                </span>
              </p>
              <p style={{ margin: "0 0 8px 0" }}><strong>{t("common.confidence", "Confidence")}:</strong> {(singleResult.confidence * 100).toFixed(2)}%</p>
              <p style={{ margin: "0 0 8px 0" }}><strong>{t("common.certainty", "Diagnostic Certainty")}:</strong> {singleResult.certainty}</p>
              <p style={{ margin: "0 0 8px 0" }}><strong>{t("common.riskLevel", "Risk Level")}:</strong> {singleResult.risk_level}</p>
              <p style={{ margin: 0, fontSize: "0.9rem", color: "var(--muted)", borderTop: "1px solid var(--border)", paddingTop: "12px", marginTop: "12px" }}>
                <strong>{t("note", "Note")}:</strong> {singleResult.suggestion}
              </p>
            </div>

            <div className="card">
              <h3 style={{ margin: "0 0 16px 0", color: "var(--heading)" }}>{t("analysis_breakdown", "Analysis Breakdown")}</h3>
              <div style={{ display: "grid", gap: "12px", marginTop: "8px" }}>
                {Object.entries(singleResult.probabilities || {}).map(([cls, score]) => (
                  <div key={cls}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px", fontSize: "0.9rem" }}>
                      <span style={{ fontWeight: 500 }}>{cls}</span>
                      <span>{(score * 100).toFixed(2)}%</span>
                    </div>
                    <div style={{ height: "6px", background: "var(--border)", borderRadius: "3px", overflow: "hidden" }}>
                      <div className="progress-bar-fill" style={{ height: "100%", width: `${score * 100}%`, background: getBarColor(cls), borderRadius: "3px" }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="card">
              <h3 style={{ margin: "0 0 14px 0", color: "var(--heading)" }}>{t("upload.gradcamTitle", "Explainable AI (Grad-CAM)")}</h3>
              {singleResult.heatmap_url ? (
                <div style={{ marginBottom: "16px" }}>
                  <GradCamViewer
                    src={resolveUrl(singleResult.heatmap_url)}
                    alt="Grad-CAM Activation Heatmap"
                    filename={`gradcam-${(singleResult.predicted_disease || "blood").toLowerCase()}.png`}
                  />
                </div>
              ) : (
                <p style={{ margin: "0 0 16px 0", color: "var(--muted)", fontSize: "0.9rem" }}>{t("no_heatmap", "No heatmap visual computed")}</p>
              )}

              {singleResult.report_url ? (
                <a
                  href={resolveUrl(singleResult.report_url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="primary-btn"
                  style={{
                    textDecoration: "none",
                    color: "white",
                    background: "linear-gradient(135deg, #10b981, #059669)",
                    boxShadow: "0 4px 12px rgba(16,185,129,0.2)",
                    width: "100%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "8px",
                    padding: "10px 16px",
                    minHeight: "44px",
                  }}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
                  </svg>
                  {t("common.downloadReport", "Download PDF Report")}
                </a>
              ) : (
                <p style={{ margin: 0, color: "var(--muted)", fontSize: "0.9rem" }}>{t("no_report", "No report generated")}</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Comprehensive Panel Result ──────────────────────────────────────── */}
      {compResult && !loading && (
        <div style={{ marginTop: "28px", animation: "fadeUp 0.4s ease-out" }}>
          {compNeedsReview && <ClinicalWarningBanner certainty="Medium" t={t} />}

          {/* Summary banner */}
          <div className="comp-summary-banner">
            <div className="csb-stat">
              <span className="csb-stat__num">{compResult.tests_run}</span>
              <span className="csb-stat__label">{t("tests_conducted", "Tests Conducted")}</span>
            </div>
            <div className="csb-divider" />
            <div className="csb-stat">
              <span className="csb-stat__num" style={{ color: "var(--danger)" }}>
                {compResult.findings.filter((f) => !["Normal", "Uninfected", "Benign"].includes(f.predicted_class)).length}
              </span>
              <span className="csb-stat__label">{t("positive_findings", "Positive Findings")}</span>
            </div>
            <div className="csb-divider" />
            <div className="csb-stat">
              <span
                className="csb-stat__num"
                style={{
                  color: getRiskColor(
                    compResult.findings.reduce((worst, f) => {
                      const priority = { "High Risk": 3, "Moderate Risk": 2, "Review Needed": 1, "Low Risk": 0 };
                      return (priority[f.risk_level] || 0) > (priority[worst] || 0) ? f.risk_level : worst;
                    }, "Low Risk")
                  ),
                }}
              >
                {compResult.findings.reduce((worst, f) => {
                  const priority = { "High Risk": 3, "Moderate Risk": 2, "Review Needed": 1, "Low Risk": 0 };
                  return (priority[f.risk_level] || 0) > (priority[worst] || 0) ? f.risk_level : worst;
                }, "Low Risk")}
              </span>
              <span className="csb-stat__label">{t("overall_risk", "Overall Risk")}</span>
            </div>
            <div className="csb-divider" />
            <div className="csb-download">
              {compResult.report_url && (
                <a
                  href={resolveUrl(compResult.report_url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="primary-btn"
                  style={{ textDecoration: "none", color: "white", background: "linear-gradient(135deg, #10b981, #059669)", boxShadow: "0 4px 12px rgba(16,185,129,0.25)", whiteSpace: "nowrap" }}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
                  </svg>
                  {t("download_combined_report", "Download Combined Report")}
                </a>
              )}
            </div>
          </div>

          {/* Per-disease finding panels */}
          <div style={{ display: "grid", gap: "12px", marginTop: "16px" }}>
            {compResult.findings.map((finding, i) => (
              <FindingPanel key={i} finding={finding} index={i} t={t} />
            ))}
          </div>
        </div>
      )}
      <ServerSettingsModal isOpen={showServerModal} onClose={() => setShowServerModal(false)} />
    </div>
  );
}
