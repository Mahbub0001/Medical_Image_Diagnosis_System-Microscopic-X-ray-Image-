import React, { useState, useRef, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import { useLanguage } from "../utils/i18n";

function buildLocalSuggestions(finding) {
  const disease = String(finding?.predicted_disease || "").toLowerCase();
  const cls = String(finding?.predicted_class || "").trim();
  const regions = finding?.focus_regions || finding?.regions || [];
  const topLabel = regions[0]?.label;

  const qs = [];
  if (disease.includes("malaria")) {
    qs.push(`What confirmatory test is recommended for ${cls || "Malaria"}?`);
  } else if (disease.includes("anemia")) {
    qs.push("Which lab tests (CBC/iron panel) should confirm this Anemia screening?");
  } else if (disease.includes("leukemia")) {
    qs.push(`What does '${cls || "this class"}' mean in ALL blast classification?`);
  } else if (disease.includes("lung") || disease.includes("pneumonia") || disease.includes("tuberculosis")) {
    qs.push(`How should a doctor confirm this ${cls || "chest X-ray"} finding?`);
  } else {
    qs.push("What confirmatory tests should be done next?");
  }

  if (topLabel) {
    qs.push(`Why did the model highlight the ${topLabel} region?`);
  } else {
    qs.push("How does Grad-CAM decide which region to highlight?");
  }

  qs.push("What does the Occlusion Flip Test prove about this result?");
  return qs;
}

export default function RagChatPanel({
  finding,
  flipResult = null,
  defaultOpen = false,
  compact = false,
}) {
  const { t } = useLanguage();
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [expandedSourceKey, setExpandedSourceKey] = useState(null);
  const [suggestions, setSuggestions] = useState(() => buildLocalSuggestions(finding));

  const endRef = useRef(null);
  const predId = finding?.prediction_id ?? finding?.id ?? null;

  useEffect(() => {
    setMessages([]);
    setError("");
    setExpandedSourceKey(null);
    setSuggestions(buildLocalSuggestions(finding));
  }, [predId, finding?.predicted_disease, finding?.predicted_class]);

  useEffect(() => {
    if (isOpen && messages.length > 0) {
      endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [messages, loading, isOpen]);

  const predictionContext = useMemo(() => {
    if (!finding) return null;
    return {
      predicted_disease: finding.predicted_disease,
      predicted_class: finding.predicted_class,
      confidence: finding.confidence,
      certainty: finding.certainty,
      risk_level: finding.risk_level,
      probabilities: finding.probabilities || {},
      focus_regions: finding.focus_regions || finding.regions || [],
    };
  }, [finding]);

  const sendQuestion = async (rawQuestion) => {
    const q = (rawQuestion ?? input).trim();
    if (!q || loading) return;

    setIsOpen(true);
    setError("");
    setInput("");

    const historyForApi = messages.map((m) => ({ role: m.role, content: m.content }));
    setMessages((prev) => [...prev, { role: "user", content: q }]);
    setLoading(true);

    try {
      const payload = {
        question: q,
        prediction_id: predId,
        history: historyForApi,
        flip_result: flipResult || null,
        prediction_context: predictionContext,
      };
      const res = await api.post("/chat/explain", payload);
      const data = res.data || {};
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: data.answer || "No answer returned.",
          sources: Array.isArray(data.sources) ? data.sources : [],
          source_mode: data.source_mode || "gemini-rag",
          retrieval_mode: data.retrieval_mode || "hybrid-gemini",
        },
      ]);
      if (Array.isArray(data.suggested_questions) && data.suggested_questions.length > 0) {
        setSuggestions(data.suggested_questions);
      }
    } catch (err) {
      const detail = err?.response?.data?.detail;
      setError(typeof detail === "string" ? detail : err?.message || "Could not reach the RAG assistant.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendQuestion(input);
  };

  if (!finding) return null;

  return (
    <div
      style={{
        marginTop: compact ? "12px" : "14px",
        border: "1px solid var(--primary-border)",
        borderRadius: "var(--radius-md)",
        background: "var(--surface-subtle)",
        overflow: "hidden",
      }}
    >
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        aria-expanded={isOpen}
        style={{
          width: "100%",
          minHeight: "46px",
          padding: "10px 14px",
          background: "var(--primary-soft)",
          border: "none",
          borderBottom: isOpen ? "1px solid var(--border)" : "none",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "10px",
          cursor: "pointer",
          textAlign: "left",
          fontFamily: "inherit",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap", minWidth: 0 }}>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="17"
            height="17"
            fill="none"
            viewBox="0 0 24 24"
            stroke="var(--primary)"
            strokeWidth="2"
            aria-hidden="true"
            style={{ flexShrink: 0 }}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M8.625 12a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0H8.25m4.125 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0H12m4.125 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 0 1-2.555-.337A5.972 5.972 0 0 1 5.41 20.97a5.969 5.969 0 0 1-.474-.065 4.48 4.48 0 0 0 .978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25Z"
            />
          </svg>
          <span style={{ fontSize: "0.88rem", fontWeight: 700, color: "var(--heading)" }}>
            {t("rag_chat_title", "Clinical RAG Assistant")}
          </span>
          <span
            style={{
              padding: "2px 8px",
              borderRadius: "var(--radius-pill)",
              fontSize: "0.75rem",
              fontWeight: 600,
              background: "var(--success-soft)",
              color: "var(--success)",
              border: "1px solid var(--success-border)",
            }}
          >
            WHO, CDC, ASH, NCCN
          </span>
          {flipResult && (
            <span className="status-badge moderate">Flip-test linked</span>
          )}
        </div>

        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "4px",
            fontSize: "0.78rem",
            fontWeight: 700,
            color: "var(--primary)",
            flexShrink: 0,
          }}
        >
          <span>{isOpen ? "Hide" : "Ask"}</span>
          <svg
            aria-hidden="true"
            xmlns="http://www.w3.org/2000/svg"
            width="15"
            height="15"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="2.2"
            style={{
              transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
              transition: "transform 0.16s ease",
            }}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
          </svg>
        </span>
      </button>

      {isOpen && (
        <div style={{ padding: "12px 14px", display: "grid", gap: "10px" }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
            {suggestions.map((q, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => sendQuestion(q)}
                disabled={loading}
                style={{
                  minHeight: "34px",
                  padding: "6px 11px",
                  borderRadius: "var(--radius-pill)",
                  border: "1px solid var(--border-strong)",
                  background: "var(--card)",
                  color: "var(--text)",
                  fontFamily: "inherit",
                  fontSize: "0.78rem",
                  fontWeight: 500,
                  cursor: loading ? "wait" : "pointer",
                  textAlign: "left",
                }}
              >
                {q}
              </button>
            ))}
          </div>

          {messages.length > 0 && (
            <div
              style={{
                maxHeight: compact ? "260px" : "340px",
                overflowY: "auto",
                display: "flex",
                flexDirection: "column",
                gap: "10px",
                padding: "10px 4px",
                borderTop: "1px solid var(--border)",
                borderBottom: "1px solid var(--border)",
              }}
            >
              {messages.map((msg, mIdx) => {
                const isUser = msg.role === "user";
                return (
                  <div
                    key={mIdx}
                    style={{
                      alignSelf: isUser ? "flex-end" : "flex-start",
                      maxWidth: "92%",
                      padding: "10px 13px",
                      borderRadius: isUser ? "12px 12px 3px 12px" : "12px 12px 12px 3px",
                      background: isUser ? "var(--primary-solid)" : "var(--card)",
                      border: isUser ? "none" : "1px solid var(--border)",
                      color: isUser ? "var(--text-on-primary)" : "var(--text)",
                      fontSize: "0.86rem",
                      lineHeight: 1.52,
                    }}
                  >
                    {!isUser && (
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "6px",
                          flexWrap: "wrap",
                          marginBottom: "5px",
                          fontSize: "0.75rem",
                          fontWeight: 600,
                          color: "var(--muted)",
                        }}
                      >
                        <span style={{ color: "var(--primary)" }}>BioLens RAG</span>
                        <span>|</span>
                        <span>{msg.source_mode === "gemini-rag" ? "Gemini grounded" : "Offline reference"}</span>
                      </div>
                    )}

                    <div style={{ whiteSpace: "pre-wrap" }}>{msg.content}</div>

                    {!isUser && Array.isArray(msg.sources) && msg.sources.length > 0 && (
                      <div style={{ marginTop: "8px", display: "flex", flexDirection: "column", gap: "6px" }}>
                        <div style={{ display: "flex", flexWrap: "wrap", gap: "5px" }}>
                          {msg.sources.map((src) => {
                            const srcKey = `${mIdx}-${src.ref}`;
                            const isExpanded = expandedSourceKey === srcKey;
                            return (
                              <button
                                key={srcKey}
                                type="button"
                                aria-expanded={isExpanded}
                                onClick={() => setExpandedSourceKey(isExpanded ? null : srcKey)}
                                style={{
                                  minHeight: "30px",
                                  padding: "3px 8px",
                                  borderRadius: "6px",
                                  border: `1px solid ${isExpanded ? "var(--primary)" : "var(--border)"}`,
                                  background: isExpanded ? "var(--primary-soft)" : "var(--surface-subtle)",
                                  color: "var(--heading)",
                                  fontFamily: "inherit",
                                  fontSize: "0.75rem",
                                  fontWeight: 600,
                                  cursor: "pointer",
                                }}
                              >
                                [{src.ref}] {src.source}
                              </button>
                            );
                          })}
                        </div>

                        {msg.sources
                          .filter((s) => expandedSourceKey === `${mIdx}-${s.ref}`)
                          .map((s) => (
                            <div
                              key={s.id}
                              style={{
                                padding: "9px 11px",
                                borderRadius: "var(--radius-sm)",
                                border: "1px solid var(--primary-border)",
                                background: "var(--surface-subtle)",
                                fontSize: "0.78rem",
                                color: "var(--text)",
                                lineHeight: 1.48,
                              }}
                            >
                              <div className="tabular-nums" style={{ fontWeight: 700, color: "var(--heading)", marginBottom: "3px" }}>
                                [{s.ref}] {s.topic} ({(s.score * 100).toFixed(0)}% match)
                              </div>
                              <div>{s.excerpt}</div>
                              {s.source_url && (
                                <a
                                  href={s.source_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  style={{
                                    display: "inline-block",
                                    marginTop: "5px",
                                    color: "var(--primary)",
                                    fontWeight: 600,
                                    fontSize: "0.76rem",
                                  }}
                                >
                                  Open reference source
                                </a>
                              )}
                            </div>
                          ))}
                      </div>
                    )}
                  </div>
                );
              })}

              {loading && (
                <div
                  role="status"
                  style={{
                    alignSelf: "flex-start",
                    padding: "8px 12px",
                    borderRadius: "var(--radius-sm)",
                    border: "1px solid var(--border)",
                    background: "var(--card)",
                    fontSize: "0.82rem",
                    color: "var(--muted)",
                  }}
                >
                  Retrieving clinical guidelines and generating cited answer...
                </div>
              )}
              <div ref={endRef} />
            </div>
          )}

          {error && (
            <div className="error-box" role="alert" style={{ marginTop: 0, padding: "9px 12px", fontSize: "0.82rem" }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={loading}
              aria-label={t("rag_chat_placeholder", "Ask a follow-up question")}
              placeholder={t(
                "rag_chat_placeholder",
                "Ask a follow-up question (English, বাংলা, or Banglish)..."
              )}
              style={{ flex: "1 1 200px", minHeight: "42px", fontSize: "0.86rem" }}
            />
            <button
              type="submit"
              className="primary-btn"
              disabled={loading || !input.trim()}
              style={{ minHeight: "42px", padding: "0 16px", fontSize: "0.85rem" }}
            >
              {loading ? "..." : "Ask"}
            </button>
            {messages.length > 0 && (
              <button
                type="button"
                className="secondary-btn secondary-btn--sm"
                style={{ minHeight: "42px" }}
                onClick={() => {
                  setMessages([]);
                  setError("");
                  setExpandedSourceKey(null);
                }}
              >
                {t("common.clear", "Clear")}
              </button>
            )}
          </form>

          <p style={{ margin: 0, fontSize: "0.75rem", color: "var(--muted)", lineHeight: 1.4, display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "6px" }}>
            <span>Grounded in BioLens curated references (WHO, CDC, ASH, NCCN, ATS/IDSA). Screening support only.</span>
            <Link to="/models#rag-kb" style={{ color: "var(--primary, #0891b2)", fontWeight: 600, textDecoration: "none" }}>
              + Upload Guideline PDF
            </Link>
          </p>
        </div>
      )}
    </div>
  );
}
