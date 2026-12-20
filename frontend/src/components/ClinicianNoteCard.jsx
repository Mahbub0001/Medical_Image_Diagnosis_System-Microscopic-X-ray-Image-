import React from "react";
import { useLanguage } from "../utils/i18n";

export default function ClinicianNoteCard({ note, source, compact = false }) {
  const { t } = useLanguage();
  if (!note) return null;

  const isGemini = String(source || "").toLowerCase() === "gemini";

  return (
    <div className="clinician-note" style={{ marginTop: compact ? "12px" : "14px" }}>
      <div className="clinician-note__head">
        <div className="clinician-note__title">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="15"
            height="15"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09Z"
            />
          </svg>
          <span>{t("clinician_note_title", "AI Clinician Note")}</span>
        </div>

        {source && (
          <span
            style={{
              padding: "2px 9px",
              borderRadius: "var(--radius-pill)",
              fontSize: "0.75rem",
              fontWeight: 700,
              background: isGemini ? "var(--success-soft)" : "var(--card)",
              color: isGemini ? "var(--success)" : "var(--muted)",
              border: `1px solid ${isGemini ? "var(--success-border)" : "var(--border)"}`,
            }}
          >
            {isGemini ? "Gemini AI" : "Clinical Template"}
          </span>
        )}
      </div>

      <p className="clinician-note__body" style={{ fontSize: compact ? "0.85rem" : "0.89rem" }}>
        {note}
      </p>
    </div>
  );
}
