import React, { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from "recharts";
import { api, resolveServerUrl } from "../api/client";
import { useLanguage } from "../utils/i18n";

const PAGE_SIZE = 15;

const isLungRecord = (item) => {
  const d = (item?.predicted_disease || "").toLowerCase();
  return d.includes("lung") || d.includes("x-ray") || d.includes("xray");
};

const escapeCsv = (val) => {
  const str = val === null || val === undefined ? "" : String(val);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

export default function HistoryPage() {
  const { t } = useLanguage();
  const [predictions, setPredictions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [modalityFilter, setModalityFilter] = useState("all"); // all | blood | lung
  const [riskFilter, setRiskFilter] = useState("all"); // all | low | moderate | high
  const [currentPage, setCurrentPage] = useState(1);

  // Patient Timeline Modal state
  const [timelinePhone, setTimelinePhone] = useState(null);
  const [timelinePatientName, setTimelinePatientName] = useState("");
  const [timelineRecords, setTimelineRecords] = useState([]);
  const [timelineLoading, setTimelineLoading] = useState(false);
  const [timelineError, setTimelineError] = useState("");

  useEffect(() => {
    fetchPredictions();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, modalityFilter, riskFilter]);

  const fetchPredictions = async () => {
    try {
      setLoading(true);
      const response = await api.get("/predict/history");
      setPredictions(Array.isArray(response.data) ? response.data : []);
      setError("");
    } catch (err) {
      setError(t("history.loadError", "Failed to load prediction history"));
      console.error("Error fetching predictions:", err);
    } finally {
      setLoading(false);
    }
  };

  const openTimeline = async (phone, name) => {
    if (!phone || phone === "N/A") return;
    setTimelinePhone(phone);
    setTimelinePatientName(name || "Patient");
    setTimelineRecords([]);
    setTimelineError("");
    setTimelineLoading(true);
    try {
      const res = await api.get(`/predict/patient/${encodeURIComponent(phone)}`);
      setTimelineRecords(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Error fetching patient timeline:", err);
      setTimelineError(t("history.timelineError", "Could not load patient timeline."));
    } finally {
      setTimelineLoading(false);
    }
  };

  const closeTimeline = () => {
    setTimelinePhone(null);
    setTimelineRecords([]);
    setTimelineError("");
  };

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleString();
  };

  const formatConfidence = (confidence) => {
    if (confidence === undefined || confidence === null) return "N/A";
    return `${(confidence * 100).toFixed(2)}%`;
  };

  const getRiskBadgeClass = (riskLevel) => {
    const r = (riskLevel || "").toLowerCase();
    if (r.includes("low")) return "status-badge low";
    if (r.includes("mod")) return "status-badge moderate";
    if (r.includes("high")) return "status-badge high";
    return "status-badge review";
  };

  const filteredPredictions = useMemo(() => {
    return predictions.filter((item) => {
      if (modalityFilter === "blood" && isLungRecord(item)) return false;
      if (modalityFilter === "lung" && !isLungRecord(item)) return false;

      if (riskFilter !== "all") {
        const r = (item.risk_level || "").toLowerCase();
        if (riskFilter === "low" && !r.includes("low")) return false;
        if (riskFilter === "moderate" && !r.includes("mod")) return false;
        if (riskFilter === "high" && !r.includes("high")) return false;
      }

      const query = searchQuery.toLowerCase().trim();
      if (!query) return true;

      const diseaseLower = (item.predicted_disease || "").toLowerCase();
      const pName = (item.patient_name || item.notes || "").toLowerCase();
      const pPhone = (item.phone_number || item.notes || "").toLowerCase();
      const className = (item.predicted_class || "").toLowerCase();
      return (
        pName.includes(query) ||
        pPhone.includes(query) ||
        diseaseLower.includes(query) ||
        className.includes(query)
      );
    });
  }, [predictions, modalityFilter, riskFilter, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredPredictions.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedPredictions = filteredPredictions.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const exportCsv = () => {
    const headers = [
      "ID",
      "Patient Name",
      "Phone Number",
      "Modality / Disease",
      "Result Class",
      "Confidence (%)",
      "Certainty",
      "Risk Level",
      "Created At"
    ];
    const rows = filteredPredictions.map((item) => {
      const patientDisplay =
        item.patient_name ||
        (item.notes || "").split(" |")[0].replace("Patient: ", "") ||
        "User";
      const phoneDisplay =
        item.phone_number ||
        (item.notes && item.notes.includes("Phone: ") ? item.notes.split("Phone: ")[1] : "N/A");
      const confPct =
        item.confidence !== undefined && item.confidence !== null
          ? (item.confidence * 100).toFixed(2)
          : "";
      return [
        item.id,
        patientDisplay,
        phoneDisplay,
        item.predicted_disease,
        item.predicted_class,
        confPct,
        item.certainty || "",
        item.risk_level || "",
        item.created_at || ""
      ]
        .map(escapeCsv)
        .join(",");
    });

    const csvContent = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `biolens-history-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const timelineChartData = useMemo(() => {
    const sorted = [...timelineRecords].sort(
      (a, b) => new Date(a.created_at || 0) - new Date(b.created_at || 0)
    );
    return sorted.map((rec, idx) => {
      const r = (rec.risk_level || "").toLowerCase();
      const riskScore = r.includes("high") ? 90 : r.includes("mod") ? 55 : 20;
      return {
        label: rec.created_at
          ? new Date(rec.created_at).toLocaleDateString(undefined, { month: "short", day: "numeric" })
          : `#${idx + 1}`,
        confidence: rec.confidence != null ? Math.round(rec.confidence * 1000) / 10 : 0,
        riskScore,
        disease: rec.predicted_disease,
        predictedClass: rec.predicted_class
      };
    });
  }, [timelineRecords]);

  const modalityPills = [
    { key: "all", label: t("history.filterAll", "All Modalities") },
    { key: "blood", label: t("history.filterBlood", "Blood Smear") },
    { key: "lung", label: t("history.filterLung", "Lung X-Ray") }
  ];

  return (
    <div className="page">
      <div
        className="page-header"
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-end",
          flexWrap: "wrap",
          gap: "16px",
          marginBottom: "20px"
        }}
      >
        <div>
          <h2>{t("history.title", "Prediction History")}</h2>
          <p>{t("history.subtitle", "Review past blood smear and chest X-ray evaluations, patient timelines, and reports.")}</p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
          <div style={{ position: "relative", minWidth: "260px" }}>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="16"
              height="16"
              fill="none"
              viewBox="0 0 24 24"
              stroke="var(--muted)"
              strokeWidth="2"
              aria-hidden="true"
              style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
            </svg>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t("history.searchPlaceholder", "Search name, phone, or disease...")}
              aria-label={t("history.searchPlaceholder", "Search name, phone, or disease")}
              style={{ width: "100%", paddingLeft: "36px", background: "var(--input-bg)" }}
            />
          </div>

          <button
            type="button"
            className="primary-btn"
            onClick={exportCsv}
            disabled={filteredPredictions.length === 0}
            style={{
              background: "var(--card-solid)",
              color: "var(--heading)",
              border: "1px solid var(--border)",
              boxShadow: "none",
              minHeight: "44px"
            }}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
            </svg>
            {t("history.exportCsv", "Export CSV")}
          </button>
        </div>
      </div>

      {/* Modality & Risk Filter Bar */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
          marginBottom: "18px"
        }}
      >
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }} role="group" aria-label="Modality filter">
          {modalityPills.map((pill) => {
            const active = modalityFilter === pill.key;
            return (
              <button
                key={pill.key}
                type="button"
                onClick={() => setModalityFilter(pill.key)}
                style={{
                  padding: "8px 14px",
                  minHeight: "38px",
                  borderRadius: "999px",
                  border: active ? "1px solid var(--primary)" : "1px solid var(--border)",
                  background: active ? "var(--primary)" : "var(--card-solid)",
                  color: active ? "#ffffff" : "var(--text)",
                  fontSize: "0.85rem",
                  fontWeight: 600,
                  cursor: "pointer"
                }}
              >
                {pill.label}
              </button>
            );
          })}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <label htmlFor="risk-filter" style={{ fontSize: "0.85rem", color: "var(--muted)", fontWeight: 600 }}>
            {t("history.riskFilterLabel", "Risk Level")}:
          </label>
          <select
            id="risk-filter"
            value={riskFilter}
            onChange={(e) => setRiskFilter(e.target.value)}
            style={{
              padding: "8px 12px",
              minHeight: "38px",
              borderRadius: "8px",
              border: "1px solid var(--border)",
              background: "var(--input-bg)",
              color: "var(--text)",
              fontSize: "0.85rem"
            }}
          >
            <option value="all">{t("history.riskAll", "All Risks")}</option>
            <option value="low">{t("history.riskLow", "Low Risk")}</option>
            <option value="moderate">{t("history.riskModerate", "Moderate Risk")}</option>
            <option value="high">{t("history.riskHigh", "High Risk")}</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="card loader-wrap">
          <div className="spinner-glow" />
          <div className="loading-text">{t("history.loading", "Loading diagnostic archives...")}</div>
        </div>
      ) : error ? (
        <div className="error-box">{error}</div>
      ) : predictions.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: "40px" }}>
          <p style={{ margin: "0 0 16px 0", color: "var(--muted)" }}>
            {t("history.empty", "No predictions recorded yet.")}
          </p>
          <Link to="/upload" className="primary-btn" style={{ textDecoration: "none", color: "white" }}>
            {t("history.uploadFirst", "Upload First Sample")}
          </Link>
        </div>
      ) : filteredPredictions.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: "40px" }}>
          <p style={{ margin: 0, color: "var(--muted)" }}>
            {t("history.noMatches", "No matching history records found.")}
          </p>
        </div>
      ) : (
        <>
          <div className="card" style={{ overflowX: "auto", padding: "0" }}>
            <table className="table">
              <thead>
                <tr>
                  <th style={{ paddingLeft: "24px" }}>{t("history.colPatient", "Patient Name")}</th>
                  <th>{t("history.colPhone", "Phone Number")}</th>
                  <th>{t("history.colDisease", "Diagnostic Type")}</th>
                  <th>{t("history.colClass", "Result Class")}</th>
                  <th>{t("history.colConfidence", "Confidence")}</th>
                  <th>{t("history.colCertainty", "Certainty")}</th>
                  <th>{t("history.colRisk", "Risk Matrix")}</th>
                  <th>{t("history.colTime", "Timestamp")}</th>
                  <th style={{ paddingRight: "24px" }}>{t("history.colActions", "Actions")}</th>
                </tr>
              </thead>
              <tbody>
                {paginatedPredictions.map((item, index) => {
                  const patientDisplay =
                    item.patient_name ||
                    (item.notes || "").split(" |")[0].replace("Patient: ", "") ||
                    "Default";
                  const phoneDisplay =
                    item.phone_number ||
                    (item.notes && item.notes.includes("Phone: ") ? item.notes.split("Phone: ")[1] : "N/A");
                  const hasValidPhone = phoneDisplay && phoneDisplay !== "N/A";
                  const reportHref = item.report_url ? resolveServerUrl(item.report_url) : "";

                  return (
                    <tr key={item.id} style={{ animation: "fadeUp 0.25s ease-out both", animationDelay: `${index * 0.03}s` }}>
                      <td style={{ paddingLeft: "24px", fontWeight: "600", color: "var(--heading)" }}>
                        {patientDisplay}
                      </td>
                      <td style={{ fontSize: "0.85rem", fontFamily: "monospace" }}>
                        {hasValidPhone ? (
                          <button
                            type="button"
                            onClick={() => openTimeline(phoneDisplay, patientDisplay)}
                            title={t("history.viewTimeline", "View patient longitudinal timeline")}
                            style={{
                              background: "none",
                              border: "none",
                              padding: 0,
                              color: "var(--primary)",
                              fontFamily: "monospace",
                              fontSize: "0.85rem",
                              fontWeight: 600,
                              cursor: "pointer",
                              textDecoration: "underline"
                            }}
                          >
                            {phoneDisplay}
                          </button>
                        ) : (
                          <span style={{ color: "var(--muted)" }}>N/A</span>
                        )}
                      </td>
                      <td>{item.predicted_disease}</td>
                      <td style={{ fontWeight: "500" }}>{item.predicted_class}</td>
                      <td>{formatConfidence(item.confidence)}</td>
                      <td>{item.certainty}</td>
                      <td>
                        <span className={getRiskBadgeClass(item.risk_level)}>
                          {item.risk_level}
                        </span>
                      </td>
                      <td style={{ fontSize: "0.83rem", color: "var(--muted)" }}>
                        {formatDate(item.created_at)}
                      </td>
                      <td style={{ paddingRight: "24px" }}>
                        <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
                          {hasValidPhone && (
                            <button
                              type="button"
                              onClick={() => openTimeline(phoneDisplay, patientDisplay)}
                              className="primary-btn"
                              style={{
                                padding: "6px 10px",
                                fontSize: "0.78rem",
                                background: "rgba(8, 145, 178, 0.12)",
                                color: "#0891b2",
                                border: "1px solid rgba(8, 145, 178, 0.25)",
                                boxShadow: "none"
                              }}
                            >
                              {t("history.timelineBtn", "Timeline")}
                            </button>
                          )}
                          {reportHref ? (
                            <a
                              href={reportHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="primary-btn"
                              style={{
                                padding: "6px 10px",
                                fontSize: "0.78rem",
                                background: "rgba(5, 150, 105, 0.12)",
                                color: "var(--success)",
                                border: "1px solid rgba(5, 150, 105, 0.25)",
                                boxShadow: "none",
                                textDecoration: "none"
                              }}
                            >
                              {t("history.viewReport", "Report")}
                            </a>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginTop: "16px",
                flexWrap: "wrap",
                gap: "12px"
              }}
            >
              <span style={{ fontSize: "0.85rem", color: "var(--muted)" }}>
                {t("history.showing", "Showing")} {(safePage - 1) * PAGE_SIZE + 1}–
                {Math.min(safePage * PAGE_SIZE, filteredPredictions.length)} {t("history.of", "of")}{" "}
                {filteredPredictions.length}
              </span>
              <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={safePage <= 1}
                  className="primary-btn"
                  style={{
                    padding: "8px 14px",
                    fontSize: "0.84rem",
                    background: "var(--card-solid)",
                    color: "var(--text)",
                    border: "1px solid var(--border)",
                    boxShadow: "none"
                  }}
                >
                  {t("history.prev", "Previous")}
                </button>
                <span style={{ fontSize: "0.85rem", fontWeight: 600 }}>
                  {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={safePage >= totalPages}
                  className="primary-btn"
                  style={{
                    padding: "8px 14px",
                    fontSize: "0.84rem",
                    background: "var(--card-solid)",
                    color: "var(--text)",
                    border: "1px solid var(--border)",
                    boxShadow: "none"
                  }}
                >
                  {t("history.next", "Next")}
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Patient Timeline Modal */}
      {timelinePhone && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="patient-timeline-title"
          onClick={closeTimeline}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(9, 14, 23, 0.72)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
            zIndex: 1000
          }}
        >
          <div
            className="card"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: "760px",
              maxHeight: "88vh",
              overflowY: "auto",
              background: "var(--card-solid)",
              border: "1px solid var(--border)"
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px", marginBottom: "16px" }}>
              <div>
                <h3 id="patient-timeline-title" style={{ margin: "0 0 4px 0", color: "var(--heading)" }}>
                  {t("history.timelineTitle", "Patient Longitudinal Timeline")}
                </h3>
                <p style={{ margin: 0, fontSize: "0.88rem", color: "var(--muted)" }}>
                  {timelinePatientName} · <span style={{ fontFamily: "monospace" }}>{timelinePhone}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={closeTimeline}
                aria-label={t("common.close", "Close")}
                style={{
                  minWidth: "40px",
                  minHeight: "40px",
                  borderRadius: "8px",
                  border: "1px solid var(--border)",
                  background: "var(--hover-bg)",
                  color: "var(--text)",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center"
                }}
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {timelineLoading ? (
              <div className="loader-wrap" style={{ padding: "32px" }}>
                <div className="spinner-glow" />
                <div className="loading-text">{t("history.loadingTimeline", "Loading patient history...")}</div>
              </div>
            ) : timelineError ? (
              <div className="error-box">{timelineError}</div>
            ) : timelineRecords.length === 0 ? (
              <p style={{ color: "var(--muted)" }}>{t("history.noTimeline", "No longitudinal records found for this patient.")}</p>
            ) : (
              <div style={{ display: "grid", gap: "20px" }}>
                {/* Confidence & Risk Trend Chart */}
                <div style={{ padding: "14px", borderRadius: "12px", border: "1px solid var(--border)", background: "var(--hover-bg)" }}>
                  <div style={{ fontSize: "0.88rem", fontWeight: 600, marginBottom: "10px", color: "var(--heading)" }}>
                    {t("history.trendChartTitle", "Confidence & Risk Index Over Time")}
                  </div>
                  <ResponsiveContainer width="100%" height={210}>
                    <LineChart data={timelineChartData} margin={{ top: 8, right: 16, left: -12, bottom: 4 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                      <XAxis dataKey="label" tick={{ fill: "var(--muted)", fontSize: 12 }} />
                      <YAxis domain={[0, 100]} tick={{ fill: "var(--muted)", fontSize: 12 }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "var(--card-solid)",
                          borderColor: "var(--border)",
                          borderRadius: "10px",
                          color: "var(--text)",
                          fontSize: "0.82rem"
                        }}
                        formatter={(val, name) => [
                          `${val}%`,
                          name === "confidence"
                            ? t("common.confidence", "Confidence")
                            : t("history.riskIndex", "Risk Index")
                        ]}
                      />
                      <Line
                        type="monotone"
                        dataKey="confidence"
                        name="confidence"
                        stroke="#0891b2"
                        strokeWidth={2.5}
                        dot={{ r: 4 }}
                        activeDot={{ r: 6 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="riskScore"
                        name="riskScore"
                        stroke="#d97706"
                        strokeWidth={2}
                        strokeDasharray="4 4"
                        dot={{ r: 3 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                {/* Chronological Test List */}
                <div style={{ display: "grid", gap: "10px" }}>
                  {timelineRecords.map((rec) => (
                    <div
                      key={rec.id}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        flexWrap: "wrap",
                        gap: "10px",
                        padding: "12px 14px",
                        borderRadius: "10px",
                        border: "1px solid var(--border)",
                        background: "var(--hover-bg)"
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 600, color: "var(--heading)", fontSize: "0.92rem" }}>
                          {rec.predicted_disease} — {rec.predicted_class}
                        </div>
                        <div style={{ fontSize: "0.8rem", color: "var(--muted)" }}>
                          {formatDate(rec.created_at)} · {t("common.confidence", "Confidence")}: {formatConfidence(rec.confidence)}
                        </div>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <span className={getRiskBadgeClass(rec.risk_level)}>{rec.risk_level}</span>
                        {rec.report_url && (
                          <a
                            href={resolveServerUrl(rec.report_url)}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ fontSize: "0.82rem", fontWeight: 600 }}
                          >
                            PDF
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
