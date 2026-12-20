import React, { useState, useCallback } from "react";
import { api, resolveServerUrl } from "../api/client";
import { useLanguage } from "../utils/i18n";

function FlipTestPanel({ finding, originalConfidence, originalClass, t }) {
  const { t: translate } = useLanguage();
  const [showFlipResults, setShowFlipResults] = useState(false);
  const [flipResults, setFlipResults] = useState(null);
  const [loadingFlip, setLoadingFlip] = useState(false);

  const triggerFlipTest = useCallback(async () => {
    if (!finding.id) return;
    setLoadingFlip(true);
    try {
      const res = await api.post("/predict/explain-flip", {
        prediction_id: finding.id,
        disease_key: "blood",
      });
      setFlipResults(res.data);
      setShowFlipResults(true);
    } catch (err) {
      console.error("Flip test failed:", err);
    } finally {
      setLoadingFlip(false);
    }
  }, [finding.id]);

  if (!finding || !finding.heatmap_url) {
    return null;
  }

  return (
    <div style={{ marginTop: "20px" }}>
      <button
        type="button"
        onClick={triggerFlipTest}
        disabled={loadingFlip}
        style={{
          width: "100%",
          marginBottom: "12px",
          padding: "10px 14px",
          borderRadius: "10px",
          border: "1px solid var(--border)",
          background: loadingFlip ? "var(--primary, #0891b2)" : "var(--card)",
          color: "var(--heading)",
          fontSize: "0.85rem",
          fontWeight: 600,
          cursor: loadingFlip ? "wait" : "pointer",
          transition: "background 0.15s ease",
        }}
      >
        {loadingFlip
          ? translate("common.loading", "Running...")
          : translate(
              "gradcam_run_flip_test",
              "Run Occlusion Flip Test"
            )}
      </button>

      {showFlipResults && (
        <div style={{
          border: "1px solid var(--border)",
          borderRadius: "12px",
          marginTop: "16px",
          background: "var(--card-solid, #0f172a)",
          overflow: "hidden",
        }}>
          <div
            style={{
              padding: "14px 16px",
              borderBottom: "1px solid var(--border)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <h4 style={{ margin: 0, fontSize: "0.9rem" }}>
              {translate("gradcam_flip_test_title", "Occlusion Flip Test Results")}
            </h4>
            <button
              type="button"
              onClick={() => setShowFlipResults(false)}
              style={{
                padding: "4px 8px",
                fontSize: "0.7rem",
                background: "transparent",
                border: "none",
                color: "var(--muted)",
                cursor: "pointer",
              }}
            >
              {translate("common.close", "Close")}
            </button>
          </div>

          <div style={{ padding: "16px" }}>
            <div style={{ marginBottom: "16px" }}>
              <p style={{ margin: "0 0 8px 0", fontWeight: 700, fontSize: "0.85rem" }}>
                {translate("gradcam_original_confidence", "Original Confidence:")}&nbsp;
                <span style={{ color: "var(--heading)", fontWeight: 400 }}>
                  {(originalConfidence * 100).toFixed(1)}%
                </span>
              </p>
              <p style={{ margin: "0 0 8px 0", fontSize: "0.85rem", color: "var(--muted)" }}>
                {translate("gradcam_original_class", "Original Prediction:")}&nbsp;
                <span style={{ color: "var(--heading)" }}>{originalClass}</span>
              </p>
            </div>

            {flipResults && (
              <div>
                <p style={{ margin: "0 0 8px 0", fontWeight: 700, fontSize: "0.85rem" }}>
                  {translate("gradcam_masked_confidence", "Masked Confidence:")}&nbsp;
                  <span style={{ color: "var(--danger, #dc2626)" }}>
                    {(flipResults.masked_confidence * 100).toFixed(1)}%
                  </span>
                </p>
                <p style={{ margin: "0 0 8px 0", fontSize: "0.85rem", color: "var(--muted)" }}>
                  {translate("gradcam_masked_class", "Masked Prediction:")}&nbsp;
                  <span style={{ color: "var(--danger, #dc2626)" }}>{flipResults.masked_predicted_class}</span>
                </p>

                <p style={{ margin: "12px 0", fontWeight: 700, fontSize: "0.85rem" }}>
                  {translate("gradcam_verdict", "Verdict:")}
                  <span
                    style={{
                      marginLeft: "8px",
                      padding: "4px 8px",
                      borderRadius: "6px",
                      fontSize: "0.75rem",
                      fontWeight: 700,
                      color: flipResults.verdict === "confirmed" ? "var(--danger, #dc2626)" : "var(--warning, #d97706)",
                    }}
                  >
                    {flipResults.verdict.toUpperCase()}
                  </span>
                </p>

                <p style={{ margin: "0", fontSize: "0.85rem", color: "var(--muted)" }}>
                  {translate("gradcam_explanation", "Explanation:")}{" "}{flipResults.explanation}
                </p>

                <div style={{ marginTop: "12px", display: "flex", gap: "8px" }}>
                  <button
                    type="button"
                    onClick={() => setShowFlipResults(false)}
                    style={{
                      flex: 1,
                      padding: "8px 12px",
                      borderRadius: "8px",
                      border: "1px solid var(--border)",
                      background: "transparent",
                      color: "var(--heading)",
                      fontSize: "0.78rem",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    {translate("common.close", "Close")}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default FlipTestPanel;