import React, { useState, useEffect, useRef } from "react";
import { api, getApiBaseUrl, resolveServerUrl } from "../api/client";
import { compressImage } from "../utils/imageCompressor";
import { SAMPLE_LUNG_TESTS, createSampleFile } from "../utils/sampleImages";
import GradCamViewer from "../components/GradCamViewer";
import { useLanguage } from "../utils/i18n";

export default function LungXrayPage() {
  const { t } = useLanguage();
  const [file, setFile] = useState(null);
  const [compressedFile, setCompressedFile] = useState(null);
  const [compressionInfo, setCompressionInfo] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [patientName, setPatientName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [loading, setLoading] = useState(false);
  const [compressing, setCompressing] = useState(false);
  const [loadingSampleId, setLoadingSampleId] = useState(null);
  const [loadingMessage, setLoadingMessage] = useState("Processing...");
  const [result, setResult] = useState(null);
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
        t("lung.load6", "Generating QR-verified diagnostic PDF report...")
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
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const processFile = async (selectedFile) => {
    setFile(selectedFile);
    setPreviewUrl(URL.createObjectURL(selectedFile));
    setCompressionInfo(null);
    setCompressedFile(null);
    setError("");
    setResult(null);

    if (selectedFile.size > 200 * 1024) {
      setCompressing(true);
      try {
        const compressed = await compressImage(selectedFile);
        setCompressedFile(compressed);
        setCompressionInfo({
          originalSize: selectedFile.size,
          compressedSize: compressed.size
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
    setError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (cameraInputRef.current) cameraInputRef.current.value = "";
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!file) return;

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const uploadFile = compressedFile || file;
      const formData = new FormData();
      formData.append("file", uploadFile, uploadFile.name || "xray.jpg");
      formData.append("patient_name", patientName || "User");
      formData.append("phone_number", phoneNumber || "");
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
        msg = `Network Error: Could not connect to backend server at "${getApiBaseUrl()}". Please verify your internet connection or check Server API settings.`;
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
    return "var(--warning)"; // Tuberculosis
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return "";
    const kb = bytes / 1024;
    if (kb < 1024) return `${kb.toFixed(1)} KB`;
    return `${(kb / 1024).toFixed(1)} MB`;
  };

  const needsReview =
    result && (result.certainty === "Low" || result.certainty === "Medium");
  const heatmapSrc = result?.heatmap_url ? resolveServerUrl(result.heatmap_url) : "";
  const reportSrc = result?.report_url ? resolveServerUrl(result.report_url) : "";

  return (
    <div className="page">
      <div className="page-header">
        <h2>{t("lung.title", "Lung X-Ray Classifier")}</h2>
        <p>{t("lung.subtitle", "Analyze chest radiographs (X-rays) for signs of Pneumonia, Tuberculosis, or Normal lungs.")}</p>
      </div>

      <div className="card">
        <form onSubmit={onSubmit} className="upload-form">
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "16px" }}>
            <label>
              {t("common.patientName", "Patient Name")}
              <input
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                placeholder={t("lung.patientPlaceholder", "Enter patient name")}
              />
            </label>
            <label>
              {t("common.patientPhone", "Phone Number (Unique ID)")}
              <input
                type="tel"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="e.g. 01712345678"
              />
            </label>
          </div>

          {/* 1-Click Sample Chest X-Rays */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "10px",
              padding: "12px 14px",
              borderRadius: "10px",
              background: "var(--hover-bg)",
              border: "1px solid var(--border)"
            }}
          >
            <span style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--label-color)" }}>
              {t("lung.trySample", "Try 1-Click Sample Radiograph:")}
            </span>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              {SAMPLE_LUNG_TESTS.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => handleTrySample(sample)}
                  disabled={Boolean(loadingSampleId)}
                  style={{
                    padding: "7px 12px",
                    minHeight: "36px",
                    borderRadius: "8px",
                    border: "1px solid var(--border)",
                    background: "var(--card-solid)",
                    color: "var(--heading)",
                    fontSize: "0.82rem",
                    fontWeight: 600,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px"
                  }}
                  title={sample.subtitle}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      width: "7px",
                      height: "7px",
                      borderRadius: "50%",
                      background: sample.accent
                    }}
                  />
                  {loadingSampleId === sample.id ? t("common.loading", "Loading...") : sample.shortLabel}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: "grid", gap: "8px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
              <span style={{ fontWeight: 600, fontSize: "0.9rem", color: "var(--label-color)" }}>
                {t("lung.scanLabel", "Chest X-Ray Scan")}
              </span>
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                style={{
                  padding: "6px 12px",
                  minHeight: "36px",
                  borderRadius: "8px",
                  border: "1px solid var(--border)",
                  background: "var(--card-solid)",
                  color: "var(--primary)",
                  fontSize: "0.82rem",
                  fontWeight: 600,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px"
                }}
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 0 1 5.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 0 0-1.134-.175 2.31 2.31 0 0 1-1.64-1.055l-.822-1.316a2.192 2.192 0 0 0-1.736-1.039 48.774 48.774 0 0 0-5.232 0 2.192 2.192 0 0 0-1.736 1.039l-.821 1.316Z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0ZM18.75 10.5h.008v.008h-.008V10.5Z" />
                </svg>
                {t("lung.cameraCapture", "Capture with Camera")}
              </button>
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={onFileChange}
                style={{ display: "none" }}
              />
            </div>

            {!file ? (
              <div
                className={`drop-zone ${dragActive ? "dragover" : ""}`}
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
              >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M12 9v6m3-3H9m12 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                </svg>
                <div>
                  <p style={{ margin: "0 0 4px 0", fontWeight: 700, color: "var(--heading)" }}>
                    {t("lung.dropPrompt", "Drag & drop chest radiograph here")}
                  </p>
                  <p style={{ margin: 0, fontSize: "0.85rem", color: "var(--muted)" }}>
                    {t("lung.dropSub", "or click to browse from system (JPG, PNG)")}
                  </p>
                </div>
                <input
                  ref={fileInputRef}
                  id="file-select-xray"
                  type="file"
                  accept=".jpg,.jpeg,.png"
                  onChange={onFileChange}
                  style={{ display: "none" }}
                />
              </div>
            ) : (
              <div
                className="card"
                style={{
                  background: "var(--hover-bg)",
                  padding: "16px",
                  display: "flex",
                  alignItems: "center",
                  gap: "16px",
                  border: "1px dashed var(--border)"
                }}
              >
                {previewUrl && (
                  <img
                    src={previewUrl}
                    alt="Chest radiograph preview"
                    style={{
                      width: "80px",
                      height: "80px",
                      objectFit: "cover",
                      borderRadius: "10px",
                      border: "1px solid var(--border)"
                    }}
                  />
                )}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p
                    style={{
                      margin: "0 0 4px 0",
                      fontWeight: 600,
                      color: "var(--heading)",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap"
                    }}
                  >
                    {file.name}
                  </p>
                  {compressing ? (
                    <p style={{ margin: 0, fontSize: "0.8rem", color: "var(--primary)", display: "flex", alignItems: "center", gap: "6px" }}>
                      {t("lung.compressing", "Optimizing image size...")}
                    </p>
                  ) : compressionInfo ? (
                    <p style={{ margin: 0, fontSize: "0.8rem", color: "var(--success)", display: "flex", alignItems: "center", gap: "6px" }}>
                      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                      </svg>
                      Compressed: {formatFileSize(compressionInfo.originalSize)} → {formatFileSize(compressionInfo.compressedSize)}
                    </p>
                  ) : (
                    <p style={{ margin: 0, fontSize: "0.8rem", color: "var(--muted)" }}>
                      Size: {formatFileSize(file.size)}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  className="primary-btn"
                  onClick={clearSelection}
                  style={{
                    padding: "8px 12px",
                    background: "rgba(239, 68, 68, 0.1)",
                    color: "var(--danger)",
                    border: "1px solid rgba(239, 68, 68, 0.25)",
                    boxShadow: "none",
                    fontSize: "0.85rem"
                  }}
                >
                  {t("lung.changeScan", "Change Scan")}
                </button>
              </div>
            )}
          </div>

          <button className="primary-btn" disabled={loading || compressing || !file} style={{ marginTop: "8px" }}>
            {compressing
              ? t("lung.compressingBtn", "Optimizing image...")
              : loading
              ? t("lung.runningBtn", "Analyzing Radiograph...")
              : t("lung.runBtn", "Run AI Diagnostics")}
          </button>
        </form>
      </div>

      {loading && (
        <div className="card loader-wrap" style={{ marginTop: "24px", animation: "fadeUp 0.3s ease-out" }}>
          <div className="spinner-glow" />
          <div className="loading-text">{loadingMessage}</div>
        </div>
      )}

      {error ? <div className="error-box">{error}</div> : null}

      {result && !loading ? (
        <div style={{ display: "grid", gap: "20px", marginTop: "20px" }}>
          {needsReview && (
            <div
              role="alert"
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: "12px",
                padding: "14px 18px",
                borderRadius: "12px",
                border: "1px solid rgba(217, 119, 6, 0.45)",
                background: "rgba(217, 119, 6, 0.1)",
                color: "var(--text)"
              }}
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="var(--warning)" strokeWidth="2" aria-hidden="true" style={{ flexShrink: 0, marginTop: "2px" }}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z" />
              </svg>
              <div>
                <strong style={{ display: "block", color: "var(--warning)", marginBottom: "2px" }}>
                  {t("lung.reviewWarningTitle", "Inconclusive / Manual Radiologist Review Recommended")}
                </strong>
                <span style={{ fontSize: "0.88rem", color: "var(--muted)" }}>
                  {t(
                    "lung.reviewWarningBody",
                    "Diagnostic certainty is rated as {{certainty}}. Please correlate with clinical history and confirm via a qualified radiologist."
                  ).replace("{{certainty}}", result.certainty)}
                </span>
              </div>
            </div>
          )}

          <div className="result-grid">
            <div className="card" style={{ borderLeft: `4px solid ${getBarColor(result.predicted_class)}` }}>
              <h3 style={{ margin: "0 0 16px 0", color: "var(--heading)" }}>
                {t("lung.findingTitle", "Diagnostic Finding")}
              </h3>
              <p style={{ margin: "0 0 8px 0" }}>
                <strong>{t("lung.diseaseLabel", "Modality")}:</strong> {result.predicted_disease}
              </p>
              <p style={{ margin: "0 0 8px 0" }}>
                <strong>{t("lung.classLabel", "Result Class")}:</strong>{" "}
                <span style={{ color: getBarColor(result.predicted_class), fontWeight: "bold" }}>
                  {result.predicted_class}
                </span>
              </p>
              <p style={{ margin: "0 0 8px 0" }}>
                <strong>{t("common.confidence", "Confidence")}:</strong> {(result.confidence * 100).toFixed(2)}%
              </p>
              <p style={{ margin: "0 0 8px 0" }}>
                <strong>{t("common.certainty", "Certainty")}:</strong> {result.certainty}
              </p>
              <p style={{ margin: "0 0 8px 0" }}>
                <strong>{t("common.riskLevel", "Risk Level")}:</strong> {result.risk_level}
              </p>
              <p
                style={{
                  margin: "12px 0 0 0",
                  fontSize: "0.9rem",
                  color: "var(--muted)",
                  borderTop: "1px solid var(--border)",
                  paddingTop: "12px"
                }}
              >
                <strong>{t("lung.noteLabel", "Clinical Note")}:</strong> {result.suggestion}
              </p>
            </div>

            <div className="card">
              <h3 style={{ margin: "0 0 16px 0", color: "var(--heading)" }}>
                {t("lung.breakdownTitle", "Class Probability Breakdown")}
              </h3>
              <div style={{ display: "grid", gap: "12px", marginTop: "8px" }}>
                {Object.entries(result.probabilities || {}).map(([className, score]) => (
                  <div key={className}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px", fontSize: "0.9rem" }}>
                      <span style={{ fontWeight: 500 }}>{className}</span>
                      <span>{(score * 100).toFixed(2)}%</span>
                    </div>
                    <div style={{ height: "6px", background: "var(--border)", borderRadius: "3px", overflow: "hidden" }}>
                      <div
                        className="progress-bar-fill"
                        style={{
                          height: "100%",
                          width: `${score * 100}%`,
                          background: getBarColor(className),
                          borderRadius: "3px"
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {reportSrc && (
                <div style={{ marginTop: "20px", paddingTop: "16px", borderTop: "1px solid var(--border)" }}>
                  <a
                    href={reportSrc}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="primary-btn"
                    style={{
                      textDecoration: "none",
                      color: "white",
                      background: "linear-gradient(135deg, #059669, #0891b2)",
                      width: "100%",
                      justifyContent: "center"
                    }}
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
                    </svg>
                    {t("common.downloadReport", "Download PDF Report")}
                  </a>
                </div>
              )}
            </div>
          </div>

          {heatmapSrc && (
            <div className="card">
              <h3 style={{ margin: "0 0 14px 0", color: "var(--heading)" }}>
                {t("lung.xaiTitle", "Explainable AI — Grad-CAM Thoracic Attention")}
              </h3>
              <GradCamViewer
                src={heatmapSrc}
                alt={`Grad-CAM heatmap for ${result.predicted_class}`}
                filename={`lung-gradcam-${result.predicted_class?.toLowerCase() || "scan"}.png`}
              />
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
