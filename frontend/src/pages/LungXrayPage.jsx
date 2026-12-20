import React, { useState, useEffect, useRef } from "react";
import { api, getApiBaseUrl, resolveServerUrl } from "../api/client";
import { compressImage } from "../utils/imageCompressor";
import { SAMPLE_LUNG_TESTS, createSampleFile } from "../utils/sampleImages";
import GradCamViewer from "../components/GradCamViewer";
import FlipTestPanel from "../components/FlipTestPanel";
import ClinicianNoteCard from "../components/ClinicianNoteCard";
import RagChatPanel from "../components/RagChatPanel";
import { useLanguage } from "../utils/i18n";

export default function LungXrayPage() {
  const { t } = useLanguage();
  const [file, setFile] = useState(null);
  const [compressedFile, setCompressedFile] = useState(null);
  const [compressionInfo, setCompressionInfo] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [patientName, setPatientName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [loading, setLoading] = useState(false);
  const [compressing, setCompressing] = useState(false);
  const [loadingSampleId, setLoadingSampleId] = useState(null);
  const [loadingMessage, setLoadingMessage] = useState("Processing...");
  const [result, setResult] = useState(null);
  const [flipResult, setFlipResult] = useState(null);
  const [error, setError] = useState("");
  const [dragActive, setDragActive] = useState(false);

  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);

  useEffect(() => {
    let interval;
    if (loading) {
      const messages = [
        t("lung.load1", "Uploading chest radiograph to diagnostic server..."),
        t("lung.load2", "Checking resolution, focus sharpness, and domain validity..."),
        t("lung.load3", "Evaluating lung fields via ResNet-18 classifier..."),
        t("lung.load4", "Identifying potential pulmonary opacity or lesions..."),
        t("lung.load5", "Synthesizing Grad-CAM layer4 activation heatmap..."),
        t("lung.load6", "Generating QR-verified diagnostic PDF report..."),
      ];
      let i = 0;
      setLoadingMessage(messages[0]);
      interval = setInterval(() => {
        i = (i + 1) % messages.length;
        setLoadingMessage(messages[i]);
      }, 1300);
    }
    return () => clearInterval(interval);
  }, [loading, t]);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(e.type === "dragenter" || e.type === "dragover");
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleDropZoneKeyDown = (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      fileInputRef.current?.click();
    }
  };

  const processFile = async (selectedFile) => {
    setFile(selectedFile);
    setPreviewUrl(URL.createObjectURL(selectedFile));
    setCompressionInfo(null);
    setCompressedFile(null);
    setError("");
    setResult(null);
    setFlipResult(null);

    if (selectedFile.size > 200 * 1024) {
      setCompressing(true);
      try {
        const compressed = await compressImage(selectedFile);
        setCompressedFile(compressed);
        setCompressionInfo({
          originalSize: selectedFile.size,
          compressedSize: compressed.size,
        });
      } catch {
        setCompressedFile(null);
      } finally {
        setCompressing(false);
      }
    }
  };

  const onFileChange = (e) => {
    const selectedFile = e.target.files?.[0] || null;
    if (selectedFile) {
      processFile(selectedFile);
    }
  };

  const handleTrySample = async (sample) => {
    setLoadingSampleId(sample.id);
    setError("");
    try {
      const sampleFile = await createSampleFile(sample);
      await processFile(sampleFile);
    } catch (err) {
      console.error("Sample generation failed:", err);
      setError(t("lung.sampleError", "Failed to load sample chest X-ray."));
    } finally {
      setLoadingSampleId(null);
    }
  };

  const clearSelection = () => {
    setFile(null);
    setCompressedFile(null);
    setCompressionInfo(null);
    setPreviewUrl("");
    setResult(null);
    setFlipResult(null);
    setError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (cameraInputRef.current) cameraInputRef.current.value = "";
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!file) return;

    const cleanPhone = phoneNumber.trim();
    if (cleanPhone && !/^01\d{9}$/.test(cleanPhone)) {
      setPhoneError(t("common.phoneInvalid", "Enter a valid 11-digit number starting with 01 (e.g. 01712345678)."));
      return;
    }

    setPhoneError("");
    setLoading(true);
    setError("");
    setResult(null);
    setFlipResult(null);

    try {
      const uploadFile = compressedFile || file;
      const formData = new FormData();
      formData.append("file", uploadFile, uploadFile.name || "xray.jpg");
      formData.append("patient_name", patientName || "User");
      formData.append("phone_number", cleanPhone);
      formData.append("disease_key", "lung");

      const response = await api.post("/predict/analyze", formData);
      setResult(response.data);
    } catch (err) {
      const detail = err?.response?.data?.detail;
      let msg = t("lung.failed", "Prediction failed.");
      if (typeof detail === "string") {
        msg = detail;
      } else if (detail && typeof detail === "object") {
        msg = detail.error || detail.message || JSON.stringify(detail);
      } else if (err?.message === "Network Error" || !err?.response) {
        msg = `Could not reach backend server at "${getApiBaseUrl()}". Check your connection or Server API settings.`;
      } else if (err?.message) {
        msg = err.message;
      }
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const getBarColor = (className) => {
    const c = (className || "").toLowerCase();
    if (c === "normal") return "var(--success)";
    if (c === "pneumonia") return "var(--danger)";
    return "var(--warning)";
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return "";
    const kb = bytes / 1024;
    if (kb < 1024) return `${kb.toFixed(1)} KB`;
    return `${(kb / 1024).toFixed(1)} MB`;
  };

  const needsReview =
    result && (result.certainty === "Low" || result.certainty === "Medium");
  const isLowCertainty = result?.certainty === "Low";
  const heatmapSrc = result?.heatmap_url ? resolveServerUrl(result.heatmap_url) : "";
  const reportSrc = result?.report_url ? resolveServerUrl(result.report_url) : "";

  return (
    <div className="page">
      <div className="page-header">
        <h2>{t("lung.title", "Lung X-Ray Classifier")}</h2>
        <p>{t("lung.subtitle", "Analyze chest radiographs for Pneumonia, Tuberculosis, or Normal lung patterns.")}</p>
      </div>

      <div className="card">
        <form onSubmit={onSubmit} className="upload-form" noValidate>
          <div className="form-grid-2">
            <label htmlFor="lung-patient-name">
              <span>{t("common.patientName", "Patient Name")}</span>
              <input
                id="lung-patient-name"
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                placeholder={t("lung.patientPlaceholder", "Enter patient name")}
              />
            </label>
            <label htmlFor="lung-patient-phone">
              <span>{t("common.patientPhone", "Phone Number")}</span>
              <input
                id="lung-patient-phone"
                type="tel"
                inputMode="numeric"
                maxLength={11}
                value={phoneNumber}
                aria-invalid={Boolean(phoneError)}
                aria-describedby={phoneError ? "lung-phone-error" : "lung-phone-hint"}
                onChange={(e) => {
                  const digitsOnly = e.target.value.replace(/\D/g, "").slice(0, 11);
                  setPhoneNumber(digitsOnly);
                  if (phoneError) setPhoneError("");
                }}
                placeholder="01XXXXXXXXX"
              />
              {phoneError ? (
                <span id="lung-phone-error" className="field-error" role="alert">
                  {phoneError}
                </span>
              ) : (
                <span id="lung-phone-hint" className="field-hint">
                  {t("common.phoneHint", "Optional 11-digit ID (01XXXXXXXXX) for longitudinal tracking.")}
                </span>
              )}
            </label>
          </div>

          {/* 1-Click Sample Chest X-Rays */}
          <div className="sample-bar">
            <span className="sample-bar__label">
              {t("lung.trySample", "Try Sample Radiograph")}
            </span>
            <div className="sample-bar-actions">
              {SAMPLE_LUNG_TESTS.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  className="sample-chip"
                  onClick={() => handleTrySample(sample)}
                  disabled={Boolean(loadingSampleId)}
                  title={sample.subtitle}
                >
                  <span
                    aria-hidden="true"
                    className="stat-card__dot"
                    style={{ background: sample.accent }}
                  />
                  {loadingSampleId === sample.id
                    ? t("common.loading", "Loading...")
                    : t(`sample.${sample.id}`, sample.shortLabel)}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: "grid", gap: "8px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
              <span className="upload-form-label" style={{ margin: 0 }}>
                {t("lung.scanLabel", "Chest X-Ray Scan")}
              </span>
              <button
                type="button"
                className="secondary-btn secondary-btn--sm"
                onClick={() => cameraInputRef.current?.click()}
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 0 1 5.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 0 0-1.134-.175 2.31 2.31 0 0 1-1.64-1.055l-.822-1.316a2.192 2.192 0 0 0-1.736-1.039 48.774 48.774 0 0 0-5.232 0 2.192 2.192 0 0 0-1.736 1.039l-.821 1.316Z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0Z" />
                </svg>
                {t("lung.cameraCapture", "Use Camera")}
              </button>
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={onFileChange}
                className="sr-only"
              />
            </div>

            {!file ? (
              <div
                role="button"
                tabIndex={0}
                className={`drop-zone ${dragActive ? "dragover" : ""}`}
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                onKeyDown={handleDropZoneKeyDown}
                aria-label={t("lung.dropPrompt", "Drop chest radiograph here or click to browse")}
              >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6" d="M12 16V4m0 0-4 4m4-4 4 4M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
                </svg>
                <div>
                  <p style={{ margin: "0 0 3px", fontWeight: 700, color: "var(--heading)" }}>
                    {t("lung.dropPrompt", "Drop chest radiograph here or click to browse")}
                  </p>
                  <p style={{ margin: 0, fontSize: "0.84rem", color: "var(--muted)" }}>
                    {t("lung.dropSub", "Supports JPG and PNG images")}
                  </p>
                </div>
                <input
                  ref={fileInputRef}
                  id="file-select-xray"
                  type="file"
                  accept=".jpg,.jpeg,.png"
                  onChange={onFileChange}
                  className="sr-only"
                />
              </div>
            ) : (
              <div className="upload-preview-card">
                {previewUrl && (
                  <img
                    src={previewUrl}
                    alt="Chest radiograph preview"
                    className="upload-preview-thumb"
                  />
                )}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p className="slot-filename" style={{ fontSize: "0.9rem" }}>{file.name}</p>
                  {compressing ? (
                    <p className="slot-status compressing">
                      {t("lung.compressing", "Optimizing image size...")}
                    </p>
                  ) : compressionInfo ? (
                    <p className="slot-status compressed tabular-nums">
                      {formatFileSize(compressionInfo.originalSize)} → {formatFileSize(compressionInfo.compressedSize)}
                    </p>
                  ) : (
                    <p className="slot-status tabular-nums">{formatFileSize(file.size)}</p>
                  )}
                </div>
                <button type="button" className="danger-ghost-btn" onClick={clearSelection}>
                  {t("lung.changeScan", "Change scan")}
                </button>
              </div>
            )}
          </div>

          <button type="submit" className="primary-btn" disabled={loading || compressing || !file}>
            {compressing
              ? t("lung.compressingBtn", "Optimizing image...")
              : loading
              ? t("lung.runningBtn", "Analyzing radiograph...")
              : t("lung.runBtn", "Analyze Chest X-Ray")}
          </button>
        </form>
      </div>

      {loading && (
        <div className="card loader-wrap" style={{ marginTop: "20px" }} role="status" aria-live="polite">
          <div className="spinner-glow" />
          <div className="loading-text">{loadingMessage}</div>
        </div>
      )}

      {error ? (
        <div className="error-box" role="alert">
          {error}
        </div>
      ) : null}

      {result && !loading ? (
        <div style={{ display: "grid", gap: "16px", marginTop: "20px" }}>
          {needsReview && (
            <div
              role="alert"
              className={
                isLowCertainty
                  ? "clinical-warning-banner clinical-warning-banner--danger"
                  : "clinical-warning-banner"
              }
              style={{ marginBottom: 0 }}
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z" />
              </svg>
              <div>
                <p className="clinical-warning-banner__title">
                  {t("lung.reviewWarningTitle", "Manual Radiologist Review Recommended")}
                </p>
                <p className="clinical-warning-banner__desc">
                  {t(
                    "lung.reviewWarningBody",
                    "Diagnostic certainty is rated as {{certainty}}. Correlate with clinical history and confirm via a qualified radiologist."
                  ).replace("{{certainty}}", result.certainty)}
                </p>
              </div>
            </div>
          )}

          <div className="result-grid" style={{ marginTop: 0 }}>
            <section className="card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", flexWrap: "wrap", marginBottom: "14px" }}>
                <h3 className="section-heading" style={{ margin: 0 }}>
                  {t("lung.findingTitle", "Diagnostic Finding")}
                </h3>
                <span
                  className="finding-panel__badge"
                  style={{
                    color: getBarColor(result.predicted_class),
                    border: `1px solid ${getBarColor(result.predicted_class)}`,
                  }}
                >
                  {result.predicted_class}
                </span>
              </div>

              <div className="finding-kv-list">
                <div className="finding-kv">
                  <span className="finding-kv__label">{t("lung.diseaseLabel", "Modality")}</span>
                  <span className="finding-kv__val">{result.predicted_disease}</span>
                </div>
                <div className="finding-kv">
                  <span className="finding-kv__label">{t("lung.classLabel", "Result Class")}</span>
                  <span className="finding-kv__val" style={{ color: getBarColor(result.predicted_class) }}>
                    {result.predicted_class}
                  </span>
                </div>
                <div className="finding-kv">
                  <span className="finding-kv__label">{t("common.confidence", "Confidence")}</span>
                  <span className="finding-kv__val">{(result.confidence * 100).toFixed(2)}%</span>
                </div>
                <div className="finding-kv">
                  <span className="finding-kv__label">{t("common.certainty", "Certainty")}</span>
                  <span className="finding-kv__val">{result.certainty}</span>
                </div>
                <div className="finding-kv">
                  <span className="finding-kv__label">{t("common.riskLevel", "Risk Level")}</span>
                  <span className="finding-kv__val">{result.risk_level}</span>
                </div>
              </div>

              {result.suggestion && (
                <p className="finding-suggestion" style={{ marginTop: "14px" }}>
                  <strong>{t("lung.noteLabel", "Clinical Note")}:</strong> {result.suggestion}
                </p>
              )}

              <ClinicianNoteCard
                note={result.clinician_note}
                source={result.clinician_note_source}
              />
              <RagChatPanel finding={result} flipResult={flipResult} />
            </section>

            <section className="card" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <h3 className="section-heading" style={{ margin: 0 }}>
                {t("lung.breakdownTitle", "Class Probability Breakdown")}
              </h3>
              <div className="prob-breakdown">
                {Object.entries(result.probabilities || {}).map(([className, score]) => (
                  <div key={className} className="prob-row">
                    <span className="prob-label">{className}</span>
                    <div className="prob-bar-wrap">
                      <div
                        className="prob-bar-fill"
                        style={{
                          width: `${score * 100}%`,
                          background: getBarColor(className),
                        }}
                      />
                    </div>
                    <span className="prob-pct">{(score * 100).toFixed(1)}%</span>
                  </div>
                ))}
              </div>

              {reportSrc && (
                <div style={{ marginTop: "auto", paddingTop: "14px", borderTop: "1px solid var(--border)" }}>
                  <a
                    href={reportSrc}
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
                </div>
              )}
            </section>
          </div>

          {heatmapSrc && (
            <section className="card">
              <h3 className="section-heading">
                {t("lung.xaiTitle", "Explainable AI — Grad-CAM Thoracic Attention")}
              </h3>
              <GradCamViewer
                src={heatmapSrc}
                alt={`Grad-CAM heatmap for ${result.predicted_class}`}
                filename={`lung-gradcam-${result.predicted_class?.toLowerCase() || "scan"}.png`}
                focusRegions={result.focus_regions || result.regions || []}
                regionUnit="lung region"
              />
              <FlipTestPanel
                finding={result}
                originalConfidence={result.confidence}
                originalClass={result.predicted_class}
                diseaseKey="lung"
                onFlipComplete={setFlipResult}
                t={t}
              />
            </section>
          )}
        </div>
      ) : null}
    </div>
  );
}
