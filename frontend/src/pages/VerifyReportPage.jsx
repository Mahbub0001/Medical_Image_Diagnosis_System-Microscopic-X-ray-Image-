import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api, resolveServerUrl } from "../api/client";
import GradCamViewer from "../components/GradCamViewer";
import ClinicianNoteCard from "../components/ClinicianNoteCard";

function getRiskColor(risk = "") {
  const r = risk.toLowerCase();
  if (r.includes("high")) return "var(--danger, #dc2626)";
  if (r.includes("mod")) return "var(--warning, #d97706)";
  if (r.includes("review")) return "#0891b2";
  return "var(--success, #059669)";
}

export default function VerifyReportPage() {
  const { predictionId } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    api
      .get(`/predict/verify/${encodeURIComponent(predictionId || "")}`)
      .then((res) => {
        if (!cancelled) setData(res.data);
      })
      .catch((err) => {
        if (!cancelled) {
          const detail = err?.response?.data?.detail;
          setError(
            typeof detail === "string"
              ? detail
              : "Could not verify this report ID. It may be invalid or removed."
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [predictionId]);

  const handleCopyHash = async () => {
    if (!data?.verification_hash) return;
    try {
      await navigator.clipboard.writeText(data.verification_hash);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  if (loading) {
    return (
      <div className="page">
        <div className="card loader-wrap" style={{ minHeight: "320px" }}>
          <div className="spinner-glow" />
          <div className="loading-text">Verifying report integrity signature...</div>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="page" style={{ maxWidth: "680px" }}>
        <div
          className="card"
          style={{
            textAlign: "center",
            padding: "40px 28px",
            border: "1px solid rgba(220, 38, 38, 0.4)",
          }}
        >
          <div
            style={{
              width: "54px",
              height: "54px",
              margin: "0 auto 14px",
              borderRadius: "50%",
              background: "rgba(220, 38, 38, 0.12)",
              color: "var(--danger, #dc2626)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m0 3.75h.008M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
            </svg>
          </div>
          <h2 style={{ margin: "0 0 8px 0", color: "var(--heading)" }}>
            Verification Failed
          </h2>
          <p style={{ margin: "0 0 20px 0", color: "var(--muted)", fontSize: "0.92rem" }}>
            {error || "Report could not be verified."}
          </p>
          <Link to="/history" className="primary-btn" style={{ textDecoration: "none", color: "#fff" }}>
            Back to Prediction History
          </Link>
        </div>
      </div>
    );
  }

  const isLung = String(data.predicted_disease || "").toLowerCase().includes("lung");

  return (
    <div className="page" style={{ maxWidth: "920px" }}>
      {/* Verification Certificate Banner */}
      <div
        className="card"
        style={{
          marginBottom: "18px",
          border: "1px solid rgba(5, 150, 105, 0.45)",
          background: "linear-gradient(135deg, rgba(5, 150, 105, 0.12), rgba(8, 145, 178, 0.08))",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "16px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
          <div
            style={{
              width: "48px",
              height: "48px",
              borderRadius: "12px",
              background: "#059669",
              color: "#ffffff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.4">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75m-3-7.036A11.959 11.959 0 0 1 3.598 6 11.99 11.99 0 0 0 3 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285Z" />
            </svg>
          </div>
          <div>
            <div style={{ fontSize: "0.72rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: "#059669" }}>
              Authentic BioLens Record
            </div>
            <h2 style={{ margin: "2px 0 4px 0", color: "var(--heading)", fontSize: "1.35rem" }}>
              Report Verified: {data.report_id}
            </h2>
            <div style={{ fontSize: "0.82rem", color: "var(--muted)" }}>
              Issued: {data.created_at ? new Date(data.created_at).toLocaleString() : "N/A"} · Privacy-masked public certificate
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleCopyHash}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            padding: "8px 12px",
            borderRadius: "8px",
            border: "1px solid var(--border)",
            background: "var(--card-solid, #0f172a)",
            color: "var(--heading)",
            fontFamily: "monospace",
            fontSize: "0.76rem",
            fontWeight: 600,
            cursor: "pointer",
          }}
          title={data.verification_hash}
        >
          <span>SHA-256: {data.short_hash}…</span>
          <span style={{ color: "#059669", fontFamily: "inherit" }}>
            {copied ? "Copied!" : "Copy"}
          </span>
        </button>
      </div>

      {/* Key Details Grid */}
      <div className="result-grid" style={{ marginBottom: "18px" }}>
        <div className="card">
          <h3 style={{ margin: "0 0 12px 0", color: "var(--heading)", fontSize: "1rem" }}>
            Masked Patient Summary
          </h3>
          <div style={{ display: "grid", gap: "8px", fontSize: "0.9rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: "12px" }}>
              <span style={{ color: "var(--muted)" }}>Patient Name</span>
              <strong style={{ color: "var(--heading)" }}>{data.masked_patient_name}</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", gap: "12px" }}>
              <span style={{ color: "var(--muted)" }}>Patient ID / Phone</span>
              <code style={{ color: "var(--heading)" }}>{data.masked_phone}</code>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", gap: "12px" }}>
              <span style={{ color: "var(--muted)" }}>Report Reference</span>
              <code style={{ color: "var(--primary)" }}>{data.report_id}</code>
            </div>
          </div>
          <p style={{ margin: "12px 0 0 0", fontSize: "0.75rem", color: "var(--muted)", borderTop: "1px solid var(--border)", paddingTop: "10px" }}>
            Personal identifiers are automatically masked on public QR verification pages to protect patient confidentiality.
          </p>
        </div>

        <div className="card" style={{ borderLeft: `4px solid ${getRiskColor(data.risk_level)}` }}>
          <h3 style={{ margin: "0 0 12px 0", color: "var(--heading)", fontSize: "1rem" }}>
            Verified Diagnostic Output
          </h3>
          <div style={{ display: "grid", gap: "8px", fontSize: "0.9rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: "12px" }}>
              <span style={{ color: "var(--muted)" }}>Category</span>
              <strong style={{ color: "var(--heading)" }}>{data.predicted_disease}</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", gap: "12px" }}>
              <span style={{ color: "var(--muted)" }}>Classification</span>
              <strong style={{ color: "var(--heading)" }}>{data.predicted_class}</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", gap: "12px" }}>
              <span style={{ color: "var(--muted)" }}>Model Confidence</span>
              <strong>{(data.confidence * 100).toFixed(2)}% ({data.certainty})</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", gap: "12px" }}>
              <span style={{ color: "var(--muted)" }}>Risk Level</span>
              <strong style={{ color: getRiskColor(data.risk_level) }}>{data.risk_level}</strong>
            </div>
          </div>
          {data.report_url && (
            <div style={{ marginTop: "14px" }}>
              <a
                href={resolveServerUrl(data.report_url)}
                target="_blank"
                rel="noopener noreferrer"
                className="primary-btn"
                style={{
                  width: "100%",
                  justifyContent: "center",
                  textDecoration: "none",
                  color: "#fff",
                  background: "linear-gradient(135deg, #059669, #0891b2)",
                }}
              >
                Open Full Verified PDF Report
              </a>
            </div>
          )}
        </div>
      </div>

      {/* Integrity Hash Box */}
      <div className="card" style={{ marginBottom: "18px", padding: "12px 16px" }}>
        <div style={{ fontSize: "0.72rem", fontWeight: 700, textTransform: "uppercase", color: "var(--muted)", marginBottom: "4px" }}>
          Full SHA-256 Record Integrity Digest
        </div>
        <code style={{ fontSize: "0.78rem", color: "var(--primary)", wordBreak: "break-all" }}>
          {data.verification_hash}
        </code>
      </div>

      {/* Clinician Note */}
      {data.clinician_note && (
        <div style={{ marginBottom: "18px" }}>
          <ClinicianNoteCard note={data.clinician_note} source={data.clinician_note_source} />
        </div>
      )}

      {/* Grad-CAM Preview */}
      {data.heatmap_url && (
        <div className="card">
          <h3 style={{ margin: "0 0 12px 0", color: "var(--heading)", fontSize: "1rem" }}>
            Grad-CAM Explainability Snapshot
          </h3>
          <GradCamViewer
            src={resolveServerUrl(data.heatmap_url)}
            alt={`Verified Grad-CAM heatmap for ${data.report_id}`}
            filename={`verified-${data.report_id}.png`}
            focusRegions={data.focus_regions || []}
            regionUnit={isLung ? "lung region" : "RBC cluster"}
          />
        </div>
      )}
    </div>
  );
}
