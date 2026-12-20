import React, { useState, useEffect, useCallback } from "react";
import { api } from "../api/client";

const DISEASE_OPTIONS = ["General", "Malaria", "Anemia", "Leukemia", "Lung X-Ray"];

export default function RagKnowledgeManager() {
  const [docsData, setDocsData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [showBase, setShowBase] = useState(false);

  const [file, setFile] = useState(null);
  const [title, setTitle] = useState("");
  const [disease, setDisease] = useState("General");
  const [sourceUrl, setSourceUrl] = useState("");

  const fetchDocuments = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get("/chat/documents");
      setDocsData(res.data);
      setError("");
    } catch (err) {
      setError("Could not load RAG knowledge base status.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  const handleIngest = async (e) => {
    e.preventDefault();
    if (!file || uploading) return;
    setUploading(true);
    setError("");
    setSuccessMsg("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("title", title.trim() || file.name.replace(/\.[^.]+$/, ""));
      fd.append("disease", disease);
      fd.append("source_url", sourceUrl.trim());
      const res = await api.post("/chat/ingest", fd);
      const d = res.data;
      setSuccessMsg(
        `Ingested "${d.title}" — added ${d.chunks_added} chunk${d.chunks_added === 1 ? "" : "s"} (Total: ${d.total_chunks}). ${
          d.embeddings_rebuilt ? "Gemini vector index rebuilt!" : "Lexical index updated."
        }`
      );
      setFile(null);
      setTitle("");
      setSourceUrl("");
      const inputEl = document.getElementById("rag-kb-file-input");
      if (inputEl) inputEl.value = "";
      await fetchDocuments();
    } catch (err) {
      const detail = err?.response?.data?.detail;
      setError(typeof detail === "string" ? detail : "Document ingestion failed.");
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (docId, docTitle) => {
    if (!docId || deletingId) return;
    setDeletingId(docId);
    setError("");
    setSuccessMsg("");
    try {
      const res = await api.delete(`/chat/documents/${encodeURIComponent(docId)}`);
      setSuccessMsg(
        `Removed "${docTitle}" (${res.data.chunks_removed} chunks removed, Total: ${res.data.total_chunks}).`
      );
      await fetchDocuments();
    } catch (err) {
      const detail = err?.response?.data?.detail;
      setError(typeof detail === "string" ? detail : "Could not delete document.");
    } finally {
      setDeletingId("");
    }
  };

  const kbInfo = docsData?.kb_info;
  const customDocs = docsData?.custom_documents || [];
  const baseSources = docsData?.base_sources || [];

  return (
    <section id="rag-kb" className="card" style={{ marginTop: "18px" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          flexWrap: "wrap",
          gap: "12px",
          marginBottom: "14px",
        }}
      >
        <div>
          <h3 className="section-heading" style={{ margin: "0 0 4px 0" }}>
            Live RAG Knowledge Base — Upload Clinical Guidelines
          </h3>
          <p style={{ margin: 0, fontSize: "0.86rem", color: "var(--muted)" }}>
            Upload hospital protocols or reference guidelines (<code>.pdf</code>, <code>.txt</code>, <code>.md</code>). BioLens chunks, embeds with <code>gemini-embedding-001</code>, and indexes them live for the Clinical RAG Assistant.
          </p>
        </div>
        {kbInfo && (
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <span
              style={{
                padding: "4px 10px",
                borderRadius: "999px",
                fontSize: "0.74rem",
                fontWeight: 700,
                background: "rgba(8, 145, 178, 0.14)",
                color: "#0891b2",
                border: "1px solid rgba(8, 145, 178, 0.3)",
              }}
            >
              {kbInfo.chunk_count} Indexed Chunks
            </span>
            <span
              style={{
                padding: "4px 10px",
                borderRadius: "999px",
                fontSize: "0.74rem",
                fontWeight: 700,
                background: kbInfo.index_cached
                  ? "rgba(5, 150, 105, 0.14)"
                  : "rgba(217, 119, 6, 0.14)",
                color: kbInfo.index_cached ? "#059669" : "#d97706",
                border: `1px solid ${
                  kbInfo.index_cached ? "rgba(5, 150, 105, 0.3)" : "rgba(217, 119, 6, 0.3)"
                }`,
              }}
            >
              {kbInfo.index_cached ? "Vector Index Ready" : "Rebuild Pending"}
            </span>
          </div>
        )}
      </div>

      {/* Upload Form */}
      <form
        onSubmit={handleIngest}
        className="inset-panel"
        style={{ display: "grid", gap: "12px", marginBottom: "16px" }}
      >
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: "12px",
          }}
        >
          <label style={{ display: "grid", gap: "4px", fontSize: "0.82rem", fontWeight: 600 }}>
            Guideline File (.pdf, .txt, .md)
            <input
              id="rag-kb-file-input"
              type="file"
              accept=".pdf,.txt,.md"
              onChange={(e) => {
                const f = e.target.files?.[0] || null;
                setFile(f);
                if (f && !title) {
                  setTitle(f.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " "));
                }
              }}
              style={{ fontSize: "0.8rem" }}
            />
          </label>

          <label style={{ display: "grid", gap: "4px", fontSize: "0.82rem", fontWeight: 600 }}>
            Guideline Title
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Dhaka Medical Malaria Protocol"
            />
          </label>

          <label style={{ display: "grid", gap: "4px", fontSize: "0.82rem", fontWeight: 600 }}>
            Disease Category
            <select value={disease} onChange={(e) => setDisease(e.target.value)}>
              {DISEASE_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>

          <label style={{ display: "grid", gap: "4px", fontSize: "0.82rem", fontWeight: 600 }}>
            Source URL (optional)
            <input
              type="url"
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
              placeholder="https://..."
            />
          </label>
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <button
            type="submit"
            disabled={!file || uploading}
            className="primary-btn"
            style={{ minHeight: "40px", padding: "8px 16px" }}
          >
            {uploading ? "Extracting, Embedding & Indexing..." : "Ingest & Re-Index Guideline"}
          </button>
        </div>
      </form>

      {error && (
        <div className="error-box" style={{ marginBottom: "12px" }}>
          {error}
        </div>
      )}
      {successMsg && (
        <div
          role="status"
          style={{
            padding: "10px 14px",
            borderRadius: "10px",
            border: "1px solid rgba(5, 150, 105, 0.35)",
            background: "rgba(5, 150, 105, 0.1)",
            color: "#059669",
            fontSize: "0.84rem",
            fontWeight: 600,
            marginBottom: "12px",
          }}
        >
          {successMsg}
        </div>
      )}

      {/* Custom Uploaded Documents */}
      <div style={{ marginBottom: "12px" }}>
        <div style={{ fontSize: "0.82rem", fontWeight: 700, color: "var(--heading)", marginBottom: "8px" }}>
          Custom Uploaded Guidelines ({customDocs.length})
        </div>
        {loading ? (
          <div style={{ fontSize: "0.84rem", color: "var(--muted)" }}>Loading indexed documents...</div>
        ) : customDocs.length === 0 ? (
          <div
            style={{
              padding: "12px 14px",
              borderRadius: "8px",
              border: "1px dashed var(--border)",
              fontSize: "0.82rem",
              color: "var(--muted)",
            }}
          >
            No custom hospital guidelines uploaded yet. Upload a PDF/TXT/MD above to immediately extend the RAG assistant.
          </div>
        ) : (
          <div style={{ display: "grid", gap: "8px" }}>
            {customDocs.map((doc) => (
              <div
                key={doc.doc_id}
                className="inset-panel"
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "10px",
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, fontSize: "0.88rem", color: "var(--heading)" }}>
                    {doc.title}
                  </div>
                  <div style={{ fontSize: "0.76rem", color: "var(--muted)" }}>
                    {doc.filename} · {doc.disease} · {doc.chunk_count} chunks
                    {doc.uploaded_at ? ` · Added ${new Date(doc.uploaded_at).toLocaleString()}` : ""}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(doc.doc_id, doc.title)}
                  disabled={deletingId === doc.doc_id}
                  style={{
                    padding: "5px 10px",
                    borderRadius: "8px",
                    border: "1px solid rgba(220, 38, 38, 0.35)",
                    background: "rgba(220, 38, 38, 0.08)",
                    color: "var(--danger, #dc2626)",
                    fontSize: "0.76rem",
                    fontWeight: 600,
                    cursor: deletingId === doc.doc_id ? "wait" : "pointer",
                  }}
                >
                  {deletingId === doc.doc_id ? "Removing..." : "Delete"}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Collapsible Built-in Sources */}
      <div>
        <button
          type="button"
          onClick={() => setShowBase((v) => !v)}
          className="secondary-btn secondary-btn--sm"
        >
          {showBase
            ? "Hide Built-in Curated Sources"
            : `View Built-in Curated Sources (${baseSources.length})`}
        </button>
        {showBase && (
          <div style={{ display: "grid", gap: "6px", marginTop: "10px" }}>
            {baseSources.map((s) => (
              <div
                key={s.source}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "6px",
                  padding: "7px 10px",
                  borderRadius: "8px",
                  border: "1px solid var(--border)",
                  fontSize: "0.78rem",
                }}
              >
                <span style={{ color: "var(--heading)", fontWeight: 600 }}>
                  {s.source}{" "}
                  <span style={{ color: "var(--muted)", fontWeight: 400 }}>({s.disease})</span>
                </span>
                <span style={{ color: "var(--muted)" }}>{s.chunk_count} chunk{s.chunk_count === 1 ? "" : "s"}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
