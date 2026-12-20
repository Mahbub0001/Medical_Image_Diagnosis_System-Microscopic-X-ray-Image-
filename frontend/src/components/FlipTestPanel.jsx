import React, { useState, useCallback, useEffect } from "react";
import { api } from "../api/client";
import { useLanguage } from "../utils/i18n";

function inferDiseaseKey(finding, explicitKey) {
  if (explicitKey) return explicitKey;
  const d = String(finding?.predicted_disease || "").toLowerCase();
  if (d.includes("lung") || d.includes("x-ray") || d.includes("xray") || d.includes("pneumonia") || d.includes("tuberculosis")) {
    return "lung";
  }
  return "blood";
}

function FlipTestPanel({ finding, originalConfidence, originalClass, diseaseKey, onFlipComplete }) {
  const { t: translate } = useLanguage();
  const [showFlipResults, setShowFlipResults] = useState(false);
  const [flipResults, setFlipResults] = useState(null);
  const [loadingFlip, setLoadingFlip] = useState(false);
  const [flipError, setFlipError] = useState("");
  const [maskTopOnly, setMaskTopOnly] = useState(false);

  const predId = finding?.prediction_id ?? finding?.id;
  const resolvedDiseaseKey = inferDiseaseKey(finding, diseaseKey);
  const regions = finding?.focus_regions || finding?.regions || [];

  useEffect(() => {
    setFlipResults(null);
    setShowFlipResults(false);
    setFlipError("");
  }, [predId]);

  const triggerFlipTest = useCallback(async () => {
    if (!predId) {
      setFlipError("Prediction ID unavailable for occlusion test. Please re-run analysis.");
      return;
    }
    setLoadingFlip(true);
    setFlipError("");
    try {
      const payload = {
        prediction_id: predId,
        disease_key: resolvedDiseaseKey,
      };
      if (maskTopOnly && regions.length > 0) {
        payload.regions = [regions[0]];
      }
      const res = await api.post("/predict/explain-flip", payload);
      setFlipResults(res.data);
      setShowFlipResults(true);
      onFlipComplete?.(res.data);
    } catch (err) {
      const detail = err?.response?.data?.detail;
      const msg =
        typeof detail === "string"
          ? detail
          : err?.message || "Occlusion flip test failed.";
      setFlipError(msg);
      console.error("Flip test failed:", err);
    } finally {
      setLoadingFlip(false);
    }
  }, [predId, resolvedDiseaseKey, maskTopOnly, regions, onFlipComplete]);

  if (!finding || !finding.heatmap_url) {
    return null;
  }

  const origConf = flipResults?.original_confidence ?? originalConfidence ?? 0;
  const maskedConf = flipResults?.masked_confidence ?? 0;
  const maskedClass = flipResults?.masked_class ?? flipResults?.masked_predicted_class ?? "—";
  const dropPts = Math.max(0, (origConf - maskedConf) * 100);
  const isConfirmed = flipResults?.verdict === "confirmed";

  return (
    <div style={{ marginTop: "14px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
        <button
          type="button"
          className="secondary-btn"
          onClick={triggerFlipTest}
          disabled={loadingFlip || !predId}
          style={{ flex: "1 1 220px", minHeight: "42px" }}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            fill="none"
            viewBox="0 0 24 24"
            stroke="var(--primary)"
            strokeWidth="2"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M9 12.75 11.25 15 15 9.75m-3-7.036A11.959 11.959 0 0 1 3.598 6 11.99 11.99 0 0 0 3 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285Z"
            />
          </svg>
          <span>
            {loadingFlip
              ? translate("gradcam_running_flip", "Masking region & re-running model...")
              : translate("gradcam_run_flip_test", "Run Occlusion Flip Test")}
          </span>
        </button>

        {regions.length > 1 && (
          <label
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              fontSize: "0.82rem",
              color: "var(--muted)",
              cursor: "pointer",
              userSelect: "none",
              minHeight: "40px",
              padding: "0 6px",
            }}
          >
            <input
              type="checkbox"
              checked={maskTopOnly}
              onChange={(e) => setMaskTopOnly(e.target.checked)}
            />
            <span>Top region only</span>
          </label>
        )}
      </div>

      {flipError && (
        <div className="error-box" role="alert" style={{ marginTop: "10px", padding: "10px 13px", fontSize: "0.84rem" }}>
          {flipError}
        </div>
      )}

      {showFlipResults && flipResults && (
        <div
          style={{
            border: `1px solid ${isConfirmed ? "var(--success-border)" : "var(--warning-border)"}`,
            borderRadius: "var(--radius-md)",
            marginTop: "12px",
            background: "var(--surface-subtle)",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              padding: "10px 14px",
              borderBottom: "1px solid var(--border)",
              background: isConfirmed ? "var(--success-soft)" : "var(--warning-soft)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "8px",
              flexWrap: "wrap",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
              <h4 style={{ margin: 0, fontSize: "0.88rem", color: "var(--heading)" }}>
                {translate("gradcam_flip_test_title", "Occlusion Flip Test Proof")}
              </h4>
              <span
                style={{
                  padding: "2px 9px",
                  borderRadius: "var(--radius-pill)",
                  fontSize: "0.75rem",
                  fontWeight: 700,
                  background: isConfirmed ? "var(--success-soft)" : "var(--warning-soft)",
                  color: isConfirmed ? "var(--success)" : "var(--warning)",
                  border: `1px solid ${isConfirmed ? "var(--success-border)" : "var(--warning-border)"}`,
                }}
              >
                {isConfirmed ? "Spatially anchored" : "Diffuse / whole-field"}
              </span>
              {flipResults.class_flipped && (
                <span className="status-badge high">Class flipped</span>
              )}
            </div>
            <button
              type="button"
              className="secondary-btn secondary-btn--sm"
              style={{ minHeight: "34px", padding: "4px 10px" }}
              onClick={() => setShowFlipResults(false)}
            >
              {translate("common.close", "Close")}
            </button>
          </div>

          <div style={{ padding: "14px", display: "grid", gap: "12px" }}>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr auto 1fr",
                gap: "12px",
                alignItems: "center",
                padding: "12px 14px",
                borderRadius: "var(--radius-sm)",
                background: "var(--card)",
                border: "1px solid var(--border)",
              }}
            >
              <div>
                <div style={{ fontSize: "0.75rem", color: "var(--muted)", fontWeight: 600 }}>
                  Original
                </div>
                <div className="tabular-nums" style={{ fontSize: "1.2rem", fontWeight: 800, color: "var(--heading)" }}>
                  {(origConf * 100).toFixed(1)}%
                </div>
                <div style={{ fontSize: "0.78rem", color: "var(--muted)" }}>
                  {flipResults.original_class || originalClass}
                </div>
              </div>

              <div style={{ textAlign: "center" }}>
                <div
                  className="tabular-nums"
                  style={{
                    fontSize: "0.8rem",
                    fontWeight: 700,
                    color: dropPts >= 15 ? "var(--danger)" : "var(--muted)",
                  }}
                >
                  -{dropPts.toFixed(1)} pts
                </div>
              </div>

              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: "0.75rem", color: "var(--muted)", fontWeight: 600 }}>
                  Masked ({flipResults.regions_masked || regions.length})
                </div>
                <div
                  className="tabular-nums"
                  style={{
                    fontSize: "1.2rem",
                    fontWeight: 800,
                    color: isConfirmed ? "var(--danger)" : "var(--heading)",
                  }}
                >
                  {(maskedConf * 100).toFixed(1)}%
                </div>
                <div style={{ fontSize: "0.78rem", color: flipResults.class_flipped ? "var(--danger)" : "var(--muted)" }}>
                  {maskedClass}
                </div>
              </div>
            </div>

            <p style={{ margin: 0, fontSize: "0.86rem", lineHeight: 1.52, color: "var(--text)" }}>
              {flipResults.explanation}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default FlipTestPanel;
