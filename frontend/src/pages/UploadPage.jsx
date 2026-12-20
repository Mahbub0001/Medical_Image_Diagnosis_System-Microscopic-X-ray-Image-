import React, { useState, useEffect, useCallback, useRef } from "react";
import { api, resolveServerUrl, getApiBaseUrl } from "../api/client";
import { compressImage } from "../utils/imageCompressor";
import { useLanguage } from "../utils/i18n";
import { SAMPLE_BLOOD_TESTS, createSampleFile } from "../utils/sampleImages";
import GradCamViewer from "../components/GradCamViewer";
import FlipTestPanel from "../components/FlipTestPanel";
import ClinicianNoteCard from "../components/ClinicianNoteCard";
import RagChatPanel from "../components/RagChatPanel";
import ServerSettingsModal from "../components/ServerSettingsModal";

function TestIcon({ type, color = "currentColor", size = 18 }) {
  if (type === "anemia") {
    return (
      <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} fill="none" viewBox="0 0 24 24" stroke={color} strokeWidth="1.9" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 2.75c-2.8 4.1-6.5 7.95-6.5 11.75a6.5 6.5 0 0 0 13 0c0-3.8-3.7-7.65-6.5-11.75Z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M9.5 15.5a2.5 2.5 0 0 0 2.5 2.5" />
      </svg>
    );
  }
  if (type === "malaria") {
    return (
      <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} fill="none" viewBox="0 0 24 24" stroke={color} strokeWidth="1.9" aria-hidden="true">
        <circle cx="12" cy="12" r="7.5" />
        <circle cx="10.2" cy="11.5" r="2.6" />
        <circle cx="14.5" cy="9.2" r="1.1" fill={color} stroke="none" />
      </svg>
    );
  }
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} fill="none" viewBox="0 0 24 24" stroke={color} strokeWidth="1.9" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 3h6m-5 0v5.25L5.2 16.4A2.25 2.25 0 0 0 7.12 19.75h9.76a2.25 2.25 0 0 0 1.92-3.35L14 8.25V3" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 14.5h9" />
    </svg>
  );
}

function CameraIcon({ size = 15 }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 0 1 5.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 0 0-1.134-.175 2.31 2.31 0 0 1-1.64-1.055l-.822-1.316a2.192 2.192 0 0 0-1.736-1.039 48.774 48.774 0 0 0-5.232 0 2.192 2.192 0 0 0-1.736 1.039l-.821 1.316Z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0Z" />
    </svg>
  );
}

function ClinicalWarningBanner({ certainty, t }) {
  if (certainty !== "Low" && certainty !== "Medium") return null;
  const isLow = certainty === "Low";

  return (
    <div
      role="alert"
      className={
        isLow
          ? "clinical-warning-banner clinical-warning-banner--danger"
          : "clinical-warning-banner"
      }
    >
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z" />
      </svg>
      <div>
        <p className="clinical-warning-banner__title">
          {t("upload.lowCertaintyTitle", "Manual Pathologist Review Recommended")}
        </p>
        <p className="clinical-warning-banner__desc">
          {t(
            "upload.lowCertaintyDesc",
            "Model certainty is {{certainty}}. Verify slide focus and staining quality, and confirm findings with a qualified pathologist before clinical action."
          ).replace("{{certainty}}", certainty)}
        </p>
      </div>
    </div>
  );
}

const TESTS = [
  {
    key: "anemia",
    label: "Anemia",
    desc: "RBC morphology analysis",
    accent: "var(--mod-malaria)",
    fieldName: "anemia_image",
  },
  {
    key: "malaria",
    label: "Malaria",
    desc: "Parasite detection",
    accent: "var(--mod-anemia)",
    fieldName: "malaria_image",
  },
  {
    key: "leukemia",
    label: "Leukemia",
    desc: "WBC blast cell analysis",
    accent: "var(--mod-blood)",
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
  if (risk.includes("Review")) return "var(--primary)";
  return "var(--success)";
};

function SlotUploader({ test, slotState, onFileSet, onClear, t }) {
  const { file, previewUrl, compressing, compressionInfo } = slotState;
  const [dragActive, setDragActive] = useState(false);
  const [loadingSample, setLoadingSample] = useState(false);
  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);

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
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            width: "34px",
            height: "34px",
            borderRadius: "8px",
            background: "var(--card)",
            border: "1px solid var(--border)",
            flexShrink: 0,
          }}
        >
          <TestIcon type={test.key} color={test.accent} size={18} />
        </span>
        <div>
          <p className="slot-title">
            {test.label} {t("upload.screening", "Screening")}
          </p>
          <p className="slot-desc">{test.desc}</p>
        </div>
      </div>

      {!file ? (
        <div style={{ display: "grid", gap: "8px" }}>
          <div
            role="button"
            tabIndex={0}
            className={`drop-zone drop-zone--compact ${dragActive ? "dragover" : ""}`}
            onDragEnter={handleDrag}
            onDragOver={handleDrag}
            onDragLeave={handleDrag}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            style={{ "--dz-accent": test.accent }}
            aria-label={`Upload ${test.label} smear image`}
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6" d="M12 16V4m0 0-4 4m4-4 4 4M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
            </svg>
            <p className="dz-label">
              {t("upload.dropOrBrowse", "Drop image or")}{" "}
              <span style={{ color: test.accent, fontWeight: 600 }}>{t("upload.browse", "browse")}</span>
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept=".jpg,.jpeg,.png"
              onChange={handleChange}
              className="sr-only"
            />
          </div>

          <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
            <button
              type="button"
              className="secondary-btn secondary-btn--sm"
              style={{ flex: 1 }}
              onClick={() => cameraInputRef.current?.click()}
            >
              <CameraIcon size={14} />
              <span>{t("upload.captureCamera", "Camera")}</span>
            </button>
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleChange}
              className="sr-only"
            />
            <button
              type="button"
              className="sample-chip"
              style={{ flex: 1, justifyContent: "center", minHeight: "38px", fontSize: "0.8rem" }}
              onClick={handleSampleClick}
              disabled={loadingSample}
            >
              <span>{loadingSample ? t("common.loading", "Loading...") : t("upload.trySample", "Try sample")}</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="slot-preview">
          <img src={previewUrl} alt={`${test.label} smear preview`} className="slot-thumb" />
          <div className="slot-meta">
            <p className="slot-filename">{file.name}</p>
            {compressing ? (
              <p className="slot-status compressing">{t("upload.compressing", "Optimizing image...")}</p>
            ) : compressionInfo ? (
              <p className="slot-status compressed tabular-nums">
                {formatFileSize(compressionInfo.originalSize)} → {formatFileSize(compressionInfo.compressedSize)}
              </p>
            ) : (
              <p className="slot-status tabular-nums">{formatFileSize(file.size)}</p>
            )}
          </div>
          <button
            type="button"
            className="slot-clear-btn"
            onClick={() => onClear(test.key)}
            title={t("common.clear", "Remove image")}
            aria-label={`Remove ${test.label} image`}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
}

function FindingPanel({ finding, index, t }) {
  const [open, setOpen] = useState(true);
  const [flipResult, setFlipResult] = useState(null);
  const accentMap = {
    Anemia: "var(--mod-malaria)",
    Malaria: "var(--mod-anemia)",
    Leukemia: "var(--mod-blood)",
  };
  const accent = accentMap[finding.test_label] || "var(--primary)";
  const badgeColor = getBarColor(finding.predicted_class);

  return (
    <div className="finding-panel" style={{ "--fp-accent": accent }}>
      <button
        type="button"
        className="finding-panel__header"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
      >
        <span className="finding-panel__dot" aria-hidden="true" />
        <span className="finding-panel__label">
          {t("upload.panel", "Panel")} {index + 1}: {finding.test_label} {t("upload.screening", "Screening")}
        </span>
        <span
          className="finding-panel__badge"
          style={{
            background: "var(--card)",
            color: badgeColor,
            border: `1px solid ${badgeColor}`,
          }}
        >
          {finding.predicted_class}
        </span>
        <svg
          aria-hidden="true"
          className={`finding-panel__chevron ${open ? "open" : ""}`}
          xmlns="http://www.w3.org/2000/svg"
          width="17"
          height="17"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="m19 9-7 7-7-7" />
        </svg>
      </button>

      {open && (
        <div className="finding-panel__body">
          <ClinicalWarningBanner certainty={finding.certainty} t={t} />

          <div className="finding-meta-grid">
            <div className="finding-meta-item">
              <span className="fmi-label">{t("upload.diseaseLabel", "Modality")}</span>
              <span className="fmi-value">{finding.predicted_disease}</span>
            </div>
            <div className="finding-meta-item">
              <span className="fmi-label">{t("common.confidence", "Confidence")}</span>
              <span className="fmi-value">{(finding.confidence * 100).toFixed(2)}%</span>
            </div>
            <div className="finding-meta-item">
              <span className="fmi-label">{t("common.certainty", "Certainty")}</span>
              <span className="fmi-value">{finding.certainty}</span>
            </div>
            <div className="finding-meta-item">
              <span className="fmi-label">{t("common.riskLevel", "Risk Level")}</span>
              <span className="fmi-value" style={{ color: getRiskColor(finding.risk_level) }}>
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
            <GradCamViewer
              src={resolveServerUrl(finding.heatmap_url)}
              alt={`${finding.test_label} Grad-CAM Heatmap`}
              filename={`gradcam-${(finding.test_label || "blood").toLowerCase()}.png`}
              compact
              focusRegions={finding.focus_regions || []}
            />
          )}

          <FlipTestPanel
            finding={finding}
            originalConfidence={finding.confidence}
            originalClass={finding.predicted_class}
            diseaseKey="blood"
            onFlipComplete={setFlipResult}
            t={t}
          />

          <ClinicianNoteCard
            note={finding.clinician_note}
            source={finding.clinician_note_source}
            compact
          />

          <RagChatPanel finding={finding} flipResult={flipResult} compact />

          {finding.suggestion && <p className="finding-suggestion">{finding.suggestion}</p>}
        </div>
      )}
    </div>
  );
}

export default function UploadPage() {
  const { t } = useLanguage();

  const [mode, setMode] = useState("single");
  const [patientName, setPatientName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState("Processing...");
  const [error, setError] = useState("");
  const [showServerModal, setShowServerModal] = useState(false);
  const [serverStatus, setServerStatus] = useState("checking"); // checking | online | offline
  const [serverUrl, setServerUrl] = useState(getApiBaseUrl());

  // Single-test state
  const [file, setFile] = useState(null);
  const [compressedFile, setCompressedFile] = useState(null);
  const [compressionInfo, setCompressionInfo] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [compressing, setCompressing] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [singleResult, setSingleResult] = useState(null);
  const [singleFlipResult, setSingleFlipResult] = useState(null);
  const [loadingSampleId, setLoadingSampleId] = useState("");

  const singleFileInputRef = useRef(null);
  const singleCameraInputRef = useRef(null);

  // Comprehensive-panel state
  const [selectedTests, setSelectedTests] = useState(new Set(["anemia"]));
  const initialSlot = { file: null, previewUrl: "", compressing: false, compressionInfo: null, compressedFile: null };
  const [slots, setSlots] = useState({
    anemia: { ...initialSlot },
    malaria: { ...initialSlot },
    leukemia: { ...initialSlot },
  });
  const [compResult, setCompResult] = useState(null);
  const [fillingAllSamples, setFillingAllSamples] = useState(false);

  const checkServer = useCallback(async (urlToCheck) => {
    const base = (urlToCheck || getApiBaseUrl()).replace(/\/+$/, "");
    setServerUrl(base);
    setServerStatus("checking");
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      const res = await fetch(`${base}/`, {
        method: "GET",
        headers: { Accept: "application/json", "ngrok-skip-browser-warning": "true" },
        signal: controller.signal,
      });
      clearTimeout(timer);
      setServerStatus(res.ok ? "online" : "offline");
    } catch {
      setServerStatus("offline");
    }
  }, []);

  useEffect(() => {
    checkServer();
  }, [checkServer]);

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

  const processSingleFile = async (selectedFile) => {
    setFile(selectedFile);
    setPreviewUrl(URL.createObjectURL(selectedFile));
    setCompressionInfo(null);
    setCompressedFile(null);
    setError("");
    setSingleResult(null);
    setSingleFlipResult(null);
    if (selectedFile.size > 200 * 1024) {
      setCompressing(true);
      try {
        const compressed = await compressImage(selectedFile);
        setCompressedFile(compressed);
        setCompressionInfo({ originalSize: selectedFile.size, compressedSize: compressed.size });
      } catch {
        setCompressedFile(null);
      } finally {
        setCompressing(false);
      }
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
    e.preventDefault();
    e.stopPropagation();
    setDragActive(e.type === "dragenter" || e.type === "dragover");
  };
  const handleSingleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files?.[0]) processSingleFile(e.dataTransfer.files[0]);
  };
  const clearSingle = () => {
    setFile(null);
    setCompressedFile(null);
    setCompressionInfo(null);
    setPreviewUrl("");
    setSingleResult(null);
    setSingleFlipResult(null);
    setError("");
    if (singleFileInputRef.current) singleFileInputRef.current.value = "";
    if (singleCameraInputRef.current) singleCameraInputRef.current.value = "";
  };

  const toggleTest = (key) => {
    setSelectedTests((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        if (next.size > 1) next.delete(key);
      } else {
        next.add(key);
      }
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

  const validatePhone = () => {
    const cleanPhone = phoneNumber.trim();
    if (cleanPhone && !/^01\d{9}$/.test(cleanPhone)) {
      setPhoneError(t("common.phoneInvalid", "Enter a valid 11-digit number starting with 01 (e.g. 01712345678)."));
      return null;
    }
    setPhoneError("");
    return cleanPhone;
  };

  const onSubmitSingle = async (e) => {
    e.preventDefault();
    if (!file) return;
    const cleanPhone = validatePhone();
    if (cleanPhone === null) return;

    setLoading(true);
    setError("");
    setSingleResult(null);
    setSingleFlipResult(null);
    try {
      const uploadFile = compressedFile || file;
      const fd = new FormData();
      fd.append("file", uploadFile, uploadFile.name || "image.jpg");
      fd.append("patient_name", patientName || "User");
      fd.append("phone_number", cleanPhone);
      fd.append("disease_key", "blood");
      const res = await api.post("/predict/analyze", fd);
      setSingleResult(res.data);
    } catch (err) {
      const detail = err?.response?.data?.detail;
      let msg = "Prediction failed.";
      if (typeof detail === "string") msg = detail;
      else if (detail?.error || detail?.message) msg = detail.error || detail.message;
      else if (err?.message === "Network Error" || !err?.response) {
        msg = `Could not reach backend server at "${getApiBaseUrl()}". Check your connection or Server API settings.`;
      } else if (err?.message) msg = err.message;
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const onSubmitComprehensive = async (e) => {
    e.preventDefault();
    const cleanPhone = validatePhone();
    if (cleanPhone === null) return;

    const activeTests = TESTS.filter((tItem) => selectedTests.has(tItem.key));
    const missingFiles = activeTests.filter((tItem) => !slots[tItem.key].file);
    if (missingFiles.length > 0) {
      setError(`Upload an image for: ${missingFiles.map((tItem) => tItem.label).join(", ")}`);
      return;
    }
    setLoading(true);
    setError("");
    setCompResult(null);
    try {
      const fd = new FormData();
      fd.append("patient_name", patientName || "User");
      fd.append("phone_number", cleanPhone);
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
        msg = `Could not reach backend server at "${getApiBaseUrl()}". Check your connection or Server API settings.`;
      } else if (err?.message) msg = err.message;
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const anySlotCompressing = TESTS.some((tItem) => selectedTests.has(tItem.key) && slots[tItem.key].compressing);
  const selectedTestsArray = TESTS.filter((tItem) => selectedTests.has(tItem.key));
  const allSlotsReady = selectedTestsArray.every((tItem) => !!slots[tItem.key].file);
  const resolveUrl = (url) => resolveServerUrl(url);
  const compNeedsReview = compResult?.findings?.some((f) => f.certainty === "Low" || f.certainty === "Medium");

  const worstRisk = compResult?.findings?.reduce((worst, f) => {
    const priority = { "High Risk": 3, "Moderate Risk": 2, "Review Needed": 1, "Low Risk": 0 };
    return (priority[f.risk_level] || 0) > (priority[worst] || 0) ? f.risk_level : worst;
  }, "Low Risk");

  const statusLabel =
    serverStatus === "online"
      ? t("server.online", "Online")
      : serverStatus === "offline"
      ? t("server.unreachable", "Unreachable")
      : t("server.checking", "Checking...");

  return (
    <div className="page">
      <div className="page-header">
        <h2>{t("upload.title", "Blood Smear Analysis")}</h2>
        <p>{t("upload.subtitle", "Upload a peripheral blood smear microscopy image for automated screening and Grad-CAM explainability.")}</p>
      </div>

      {/* Honest live server status bar */}
      <div className="server-status-bar">
        <div className="server-status-bar__info">
          <span className={`status-dot status-dot--${serverStatus}`} aria-hidden="true" />
          <span style={{ color: "var(--muted)", fontWeight: 600, flexShrink: 0 }}>
            {t("server.active", "Server")} ({statusLabel}):
          </span>
          <code style={{ wordBreak: "break-all" }}>{serverUrl}</code>
        </div>
        <button
          type="button"
          className="secondary-btn secondary-btn--sm"
          onClick={() => setShowServerModal(true)}
        >
          {t("server.change", "Change server")}
        </button>
      </div>

      {/* Mode Toggle */}
      <div className="mode-toggle" role="group" aria-label="Analysis mode">
        <button
          id="mode-single"
          type="button"
          aria-pressed={mode === "single"}
          className={`mode-toggle__btn ${mode === "single" ? "active" : ""}`}
          onClick={() => {
            setMode("single");
            setError("");
            setSingleResult(null);
            setCompResult(null);
          }}
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 0 0 2.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 0 0-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 0 0 .75-.75 2.25 2.25 0 0 0-.1-.664m-5.8 0A2.251 2.251 0 0 1 13.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25" />
          </svg>
          {t("upload.singleMode", "Single Test")}
        </button>
        <button
          id="mode-comprehensive"
          type="button"
          aria-pressed={mode === "comprehensive"}
          className={`mode-toggle__btn ${mode === "comprehensive" ? "active" : ""}`}
          onClick={() => {
            setMode("comprehensive");
            setError("");
            setSingleResult(null);
            setCompResult(null);
          }}
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 12h16.5m-16.5 3.75h16.5M3.75 19.5h16.5M5.625 4.5h12.75a1.875 1.875 0 0 1 0 3.75H5.625a1.875 1.875 0 0 1 0-3.75Z" />
          </svg>
          {t("upload.panelMode", "Comprehensive Panel")}
        </button>
      </div>

      {/* Patient Info & Upload Form */}
      <div className="card" style={{ marginTop: "16px" }}>
        <form onSubmit={mode === "single" ? onSubmitSingle : onSubmitComprehensive} className="upload-form" noValidate>
          <div className="form-grid-2">
            <label htmlFor="blood-patient-name">
              <span>{t("common.patientName", "Patient Name")}</span>
              <input
                id="blood-patient-name"
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                placeholder={t("upload.patientPlaceholder", "Enter patient name")}
              />
            </label>
            <label htmlFor="blood-patient-phone">
              <span>{t("common.patientPhone", "Phone Number")}</span>
              <input
                id="blood-patient-phone"
                type="tel"
                inputMode="numeric"
                maxLength={11}
                value={phoneNumber}
                aria-invalid={Boolean(phoneError)}
                aria-describedby={phoneError ? "blood-phone-error" : "blood-phone-hint"}
                onChange={(e) => {
                  const digitsOnly = e.target.value.replace(/\D/g, "").slice(0, 11);
                  setPhoneNumber(digitsOnly);
                  if (phoneError) setPhoneError("");
                }}
                placeholder="01XXXXXXXXX"
              />
              {phoneError ? (
                <span id="blood-phone-error" className="field-error" role="alert">
                  {phoneError}
                </span>
              ) : (
                <span id="blood-phone-hint" className="field-hint">
                  {t("common.phoneHint", "Optional 11-digit ID (01XXXXXXXXX) for longitudinal tracking.")}
                </span>
              )}
            </label>
          </div>

          {/* Single Test Mode */}
          {mode === "single" && (
            <div style={{ display: "grid", gap: "14px" }}>
              <div className="sample-bar">
                <span className="sample-bar__label">{t("upload.trySample", "Try Sample Smear")}</span>
                <div className="sample-bar-actions">
                  {SAMPLE_BLOOD_TESTS.map((sample) => (
                    <button
                      key={sample.id}
                      type="button"
                      className="sample-chip"
                      onClick={() => handleLoadSingleSample(sample)}
                      disabled={Boolean(loadingSampleId)}
                    >
                      <TestIcon type={sample.testKey} color={sample.accent} size={15} />
                      <span>
                        {loadingSampleId === sample.id
                          ? t("common.loading", "Loading...")
                          : t(`sample.${sample.testKey}-smear`, sample.label)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "8px" }}>
                <span className="upload-form-label" style={{ margin: 0 }}>
                  {t("upload.smearLabel", "Slide Smear Image")}
                </span>
                <button
                  type="button"
                  className="secondary-btn secondary-btn--sm"
                  onClick={() => singleCameraInputRef.current?.click()}
                >
                  <CameraIcon size={15} />
                  <span>{t("upload.captureCamera", "Use Camera")}</span>
                </button>
                <input
                  ref={singleCameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) processSingleFile(f);
                  }}
                  className="sr-only"
                />
              </div>

              {!file ? (
                <div
                  role="button"
                  tabIndex={0}
                  className={`drop-zone ${dragActive ? "dragover" : ""}`}
                  onDragEnter={handleSingleDrag}
                  onDragOver={handleSingleDrag}
                  onDragLeave={handleSingleDrag}
                  onDrop={handleSingleDrop}
                  onClick={() => singleFileInputRef.current?.click()}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      singleFileInputRef.current?.click();
                    }
                  }}
                  aria-label={t("upload.dropHint", "Drop microscopy image here or click to browse")}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6" d="M12 16V4m0 0-4 4m4-4 4 4M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
                  </svg>
                  <div>
                    <p style={{ margin: "0 0 3px", fontWeight: 700, color: "var(--heading)" }}>
                      {t("upload.dropHint", "Drop microscopy image here or click to browse")}
                    </p>
                    <p style={{ margin: 0, fontSize: "0.84rem", color: "var(--muted)" }}>
                      {t("upload.dropSub", "Supports JPG and PNG images")}
                    </p>
                  </div>
                  <input
                    ref={singleFileInputRef}
                    type="file"
                    accept=".jpg,.jpeg,.png"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) processSingleFile(f);
                    }}
                    className="sr-only"
                  />
                </div>
              ) : (
                <div className="upload-preview-card">
                  {previewUrl && <img src={previewUrl} alt="Selected blood smear preview" className="upload-preview-thumb" />}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p className="slot-filename" style={{ fontSize: "0.9rem" }}>{file.name}</p>
                    {compressing ? (
                      <p className="slot-status compressing">{t("upload.compressing", "Optimizing image...")}</p>
                    ) : compressionInfo ? (
                      <p className="slot-status compressed tabular-nums">
                        {formatFileSize(compressionInfo.originalSize)} → {formatFileSize(compressionInfo.compressedSize)}
                      </p>
                    ) : (
                      <p className="slot-status tabular-nums">{formatFileSize(file.size)}</p>
                    )}
                  </div>
                  <button type="button" className="danger-ghost-btn" onClick={clearSingle}>
                    {t("upload.change", "Change")}
                  </button>
                </div>
              )}

              <button type="submit" className="primary-btn" disabled={loading || compressing || !file}>
                {compressing
                  ? t("upload.compressing", "Optimizing image...")
                  : loading
                  ? t("upload.analyzing", "Analyzing smear...")
                  : t("upload.analyzeBtn", "Run Blood Smear Analysis")}
              </button>
            </div>
          )}

          {/* Comprehensive Panel Mode */}
          {mode === "comprehensive" && (
            <div style={{ display: "grid", gap: "18px" }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "8px" }}>
                  <span className="upload-form-label" style={{ margin: 0 }}>
                    {t("upload.selectTests", "Select Tests to Run")}
                  </span>
                  <button
                    type="button"
                    className="secondary-btn secondary-btn--sm"
                    onClick={handleFillSelectedSamples}
                    disabled={fillingAllSamples}
                  >
                    {fillingAllSamples ? t("common.loading", "Loading...") : t("upload.fillSamples", "Fill with sample smears")}
                  </button>
                </div>
                <p style={{ margin: "4px 0 12px", fontSize: "0.85rem", color: "var(--muted)" }}>
                  {t("upload.selectTestsDesc", "Choose one or more conditions to screen. Upload one smear image per selected test.")}
                </p>
                <div className="test-chips">
                  {TESTS.map((tItem) => {
                    const active = selectedTests.has(tItem.key);
                    return (
                      <button
                        key={tItem.key}
                        id={`chip-${tItem.key}`}
                        type="button"
                        aria-pressed={active}
                        className={`test-chip ${active ? "active" : ""}`}
                        style={{ "--chip-accent": tItem.accent }}
                        onClick={() => toggleTest(tItem.key)}
                      >
                        <span className="test-chip__check" aria-hidden="true">
                          {active ? (
                            <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3">
                              <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                            </svg>
                          ) : null}
                        </span>
                        <TestIcon type={tItem.key} color={tItem.accent} size={18} />
                        <div className="test-chip__text">
                          <span className="test-chip__name">{tItem.label}</span>
                          <span className="test-chip__desc">{tItem.desc}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <span className="upload-form-label">
                  {t("upload.smearSlots", "Upload Smear Images")}
                  <span className="upload-form-sublabel">
                    ({selectedTests.size} selected)
                  </span>
                </span>
                <div className="test-slots-grid">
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
                type="submit"
                className="primary-btn"
                disabled={loading || anySlotCompressing || !allSlotsReady}
              >
                {anySlotCompressing
                  ? t("upload.compressing", "Optimizing images...")
                  : loading
                  ? t("upload.analyzing", "Running comprehensive analysis...")
                  : `Submit ${selectedTests.size} test${selectedTests.size > 1 ? "s" : ""} for analysis`}
              </button>
            </div>
          )}
        </form>
      </div>

      {loading && (
        <div className="card loader-wrap" style={{ marginTop: "20px" }} role="status" aria-live="polite">
          <div className="spinner-glow" />
          <div className="loading-text">{loadingMessage}</div>
        </div>
      )}

      {error && (
        <div className="error-box" role="alert">
          {error}
        </div>
      )}

      {/* Single Test Result — 2-col summary + full-width Grad-CAM stage */}
      {singleResult && !loading && (
        <div style={{ display: "grid", gap: "16px", marginTop: "20px" }}>
          <ClinicalWarningBanner certainty={singleResult.certainty} t={t} />

          <div className="result-grid" style={{ marginTop: 0 }}>
            <section className="card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", flexWrap: "wrap", marginBottom: "14px" }}>
                <h3 className="section-heading" style={{ margin: 0 }}>
                  {t("upload.findingTitle", "Diagnostic Finding")}
                </h3>
                <span
                  className="finding-panel__badge"
                  style={{
                    color: getBarColor(singleResult.predicted_class),
                    border: `1px solid ${getBarColor(singleResult.predicted_class)}`,
                  }}
                >
                  {singleResult.predicted_class}
                </span>
              </div>

              <div className="finding-kv-list">
                <div className="finding-kv">
                  <span className="finding-kv__label">{t("upload.diseaseLabel", "Modality")}</span>
                  <span className="finding-kv__val">{singleResult.predicted_disease}</span>
                </div>
                <div className="finding-kv">
                  <span className="finding-kv__label">{t("upload.classLabel", "Result Class")}</span>
                  <span className="finding-kv__val" style={{ color: getBarColor(singleResult.predicted_class) }}>
                    {singleResult.predicted_class}
                  </span>
                </div>
                <div className="finding-kv">
                  <span className="finding-kv__label">{t("common.confidence", "Confidence")}</span>
                  <span className="finding-kv__val">{(singleResult.confidence * 100).toFixed(2)}%</span>
                </div>
                <div className="finding-kv">
                  <span className="finding-kv__label">{t("common.certainty", "Certainty")}</span>
                  <span className="finding-kv__val">{singleResult.certainty}</span>
                </div>
                <div className="finding-kv">
                  <span className="finding-kv__label">{t("common.riskLevel", "Risk Level")}</span>
                  <span className="finding-kv__val" style={{ color: getRiskColor(singleResult.risk_level) }}>
                    {singleResult.risk_level}
                  </span>
                </div>
              </div>

              {singleResult.suggestion && (
                <p className="finding-suggestion" style={{ marginTop: "14px" }}>
                  <strong>{t("upload.noteLabel", "Clinical Note")}:</strong> {singleResult.suggestion}
                </p>
              )}

              <ClinicianNoteCard
                note={singleResult.clinician_note}
                source={singleResult.clinician_note_source}
              />
              <RagChatPanel finding={singleResult} flipResult={singleFlipResult} />
            </section>

            <section className="card" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <h3 className="section-heading" style={{ margin: 0 }}>
                {t("upload.breakdownTitle", "Class Probability Breakdown")}
              </h3>
              <div className="prob-breakdown">
                {Object.entries(singleResult.probabilities || {}).map(([cls, score]) => (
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

              <div style={{ marginTop: "auto", paddingTop: "14px", borderTop: "1px solid var(--border)" }}>
                {singleResult.report_url ? (
                  <a
                    href={resolveUrl(singleResult.report_url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="primary-btn"
                    style={{ width: "100%" }}
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
                    </svg>
                    {t("common.downloadReport", "Download PDF Report")}
                  </a>
                ) : (
                  <p style={{ margin: 0, color: "var(--muted)", fontSize: "0.88rem" }}>
                    {t("upload.noReport", "No PDF report generated for this scan.")}
                  </p>
                )}
              </div>
            </section>
          </div>

          <section className="card">
            <h3 className="section-heading">
              {t("upload.gradcamTitle", "Explainable AI — Grad-CAM Heatmap")}
            </h3>
            {singleResult.heatmap_url ? (
              <>
                <GradCamViewer
                  src={resolveUrl(singleResult.heatmap_url)}
                  alt="Grad-CAM Activation Heatmap"
                  filename={`gradcam-${(singleResult.predicted_disease || "blood").toLowerCase()}.png`}
                  focusRegions={singleResult.focus_regions || singleResult.regions || []}
                  regionUnit="RBC cluster"
                />
                <FlipTestPanel
                  finding={singleResult}
                  originalConfidence={singleResult.confidence}
                  originalClass={singleResult.predicted_class}
                  diseaseKey="blood"
                  onFlipComplete={setSingleFlipResult}
                  t={t}
                />
              </>
            ) : (
              <p style={{ margin: 0, color: "var(--muted)", fontSize: "0.9rem" }}>
                {t("upload.noHeatmap", "No heatmap visualization available for this scan.")}
              </p>
            )}
          </section>
        </div>
      )}

      {/* Comprehensive Panel Result */}
      {compResult && !loading && (
        <div style={{ display: "grid", gap: "16px", marginTop: "20px" }}>
          {compNeedsReview && <ClinicalWarningBanner certainty="Medium" t={t} />}

          <div className="comp-summary-banner">
            <div className="csb-stat">
              <span className="csb-stat__num">{compResult.tests_run}</span>
              <span className="csb-stat__label">{t("upload.testsConducted", "Tests Conducted")}</span>
            </div>
            <div className="csb-divider" />
            <div className="csb-stat">
              <span className="csb-stat__num" style={{ color: "var(--danger)" }}>
                {compResult.findings.filter((f) => !["Normal", "Uninfected", "Benign"].includes(f.predicted_class)).length}
              </span>
              <span className="csb-stat__label">{t("upload.positiveFindings", "Positive Findings")}</span>
            </div>
            <div className="csb-divider" />
            <div className="csb-stat">
              <span className="csb-stat__num" style={{ color: getRiskColor(worstRisk) }}>
                {worstRisk}
              </span>
              <span className="csb-stat__label">{t("upload.overallRisk", "Overall Risk")}</span>
            </div>
            <div className="csb-download">
              {compResult.report_url && (
                <a
                  href={resolveUrl(compResult.report_url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="primary-btn"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
                  </svg>
                  {t("upload.downloadCombined", "Download Combined Report")}
                </a>
              )}
            </div>
          </div>

          <div style={{ display: "grid", gap: "12px" }}>
            {compResult.findings.map((finding, i) => (
              <FindingPanel key={i} finding={finding} index={i} t={t} />
            ))}
          </div>
        </div>
      )}

      <ServerSettingsModal
        isOpen={showServerModal}
        onClose={() => setShowServerModal(false)}
        onSaved={(newUrl) => checkServer(newUrl)}
      />
    </div>
  );
}
