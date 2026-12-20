import React, { useState, useEffect, useRef } from "react";
import { getApiBaseUrl, setApiBaseUrl } from "../api/client";
import { useLanguage } from "../utils/i18n";

export default function ServerSettingsModal({ isOpen, onClose, onSaved }) {
  const { t } = useLanguage();
  const [url, setUrl] = useState(getApiBaseUrl());
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    setUrl(getApiBaseUrl());
    setTestResult(null);

    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    const focusTimer = setTimeout(() => inputRef.current?.focus(), 40);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      clearTimeout(focusTimer);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleTest = async () => {
    const cleanUrl = url.trim().replace(/\/+$/, "");
    if (!cleanUrl) {
      setTestResult({
        success: false,
        message: t("server.emptyUrl", "Enter a valid server URL before testing."),
      });
      return;
    }

    setTesting(true);
    setTestResult(null);
    try {
      const res = await fetch(`${cleanUrl}/`, {
        method: "GET",
        headers: {
          Accept: "application/json",
          "ngrok-skip-browser-warning": "true",
        },
      });
      if (res.ok) {
        const data = await res.json().catch(() => ({}));
        setTestResult({
          success: true,
          message: `Connected: ${data.message || "BioLens API online"}`,
        });
      } else {
        setTestResult({
          success: false,
          message: `Server returned HTTP ${res.status}. Verify the endpoint URL.`,
        });
      }
    } catch (err) {
      setTestResult({
        success: false,
        message: `Connection failed (${err.message}). Verify the backend is running and reachable.`,
      });
    } finally {
      setTesting(false);
    }
  };

  const handleSave = (e) => {
    e.preventDefault();
    const clean = url.trim().replace(/\/+$/, "");
    setApiBaseUrl(clean);
    onSaved?.(clean);
    onClose();
    if (!onSaved) {
      window.location.reload();
    }
  };

  const handleReset = () => {
    setApiBaseUrl("");
    const defaultUrl =
      import.meta.env.VITE_API_URL || "https://mahbub0001-medical-image-classifier.hf.space";
    setUrl(defaultUrl);
    setTestResult(null);
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="server-settings-title"
      onClick={onClose}
    >
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 id="server-settings-title">
            <svg
              aria-hidden="true"
              xmlns="http://www.w3.org/2000/svg"
              width="19"
              height="19"
              viewBox="0 0 24 24"
              fill="none"
              stroke="var(--primary)"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="2" y="3" width="20" height="7" rx="2" />
              <rect x="2" y="14" width="20" height="7" rx="2" />
              <line x1="6" y1="6.5" x2="6.01" y2="6.5" />
              <line x1="6" y1="17.5" x2="6.01" y2="17.5" />
            </svg>
            {t("server.title", "Backend Server Settings")}
          </h3>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label={t("common.close", "Close")}
          >
            <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <p style={{ fontSize: "0.88rem", color: "var(--muted)", margin: "0 0 16px", lineHeight: 1.5 }}>
          {t(
            "server.description",
            "Set the AI inference backend URL. On mobile devices, use your cloud deployment URL or local network IP (for example http://192.168.1.105:10000)."
          )}
        </p>

        <form onSubmit={handleSave}>
          <label className="field-label" htmlFor="api-base-url-input">
            {t("server.urlLabel", "API Base URL")}
            <input
              ref={inputRef}
              id="api-base-url-input"
              type="url"
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                setTestResult(null);
              }}
              placeholder="https://biolens-backend.onrender.com"
            />
          </label>

          {testResult && (
            <div
              role="status"
              style={{
                padding: "10px 13px",
                borderRadius: "var(--radius-sm)",
                marginTop: "14px",
                fontSize: "0.85rem",
                lineHeight: 1.45,
                background: testResult.success ? "var(--success-soft)" : "var(--danger-soft)",
                color: testResult.success ? "var(--success)" : "var(--danger)",
                border: `1px solid ${testResult.success ? "var(--success-border)" : "var(--danger-border)"}`,
              }}
            >
              {testResult.message}
            </div>
          )}

          <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end", flexWrap: "wrap", marginTop: "20px" }}>
            <button type="button" className="secondary-btn" onClick={handleReset}>
              {t("server.resetDefault", "Reset default")}
            </button>
            <button
              type="button"
              className="secondary-btn"
              onClick={handleTest}
              disabled={testing}
            >
              {testing ? t("server.testing", "Testing...") : t("server.testConnection", "Test connection")}
            </button>
            <button type="submit" className="primary-btn">
              {t("server.saveApply", "Save changes")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
