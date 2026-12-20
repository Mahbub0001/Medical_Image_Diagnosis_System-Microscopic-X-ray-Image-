import React, { useState, useEffect, useMemo, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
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
  const [modalityFilter, setModalityFilter] = useState("all");
  const [riskFilter, setRiskFilter] = useState("all");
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

  const closeTimeline = useCallback(() => {
    setTimelinePhone(null);
    setTimelineRecords([]);
    setTimelineError("");
  }, []);

  useEffect(() => {
    if (!timelinePhone) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") closeTimeline();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [timelinePhone, closeTimeline]);

  const fetchPredictions = async () => {
    try {
      setLoading(true);
      const response = await api.get("/predict/history");
      setPredictions(Array.isArray(response.data) ? response.data : []);
      setError("");
    } catch (err) {
      setError(t("history.loadError", "Failed to load prediction history."));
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

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleString();
  };

  const formatConfidence = (confidence) => {
    if (confidence === undefined || confidence === null) return "N/A";
    return `${(confidence * 100).toFixed(1)}%`;
  };

  const getRiskBadgeClass = (riskLevel) => {
    const r = (riskLevel || "").toLowerCase();
    if (r.includes("low")) return "status-badge low";
    if (r.includes("mod")) return "status-badge moderate";
    if (r.includes("high")) return "status-badge high";
    return "status-badge review";
  };

  const hasActiveFilters =
    searchQuery.trim() !== "" || modalityFilter !== "all" || riskFilter !== "all";

  const clearFilters = () => {
    setSearchQuery("");
    setModalityFilter("all");
    setRiskFilter("all");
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
      "Created At",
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
        item.created_at || "",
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
        predictedClass: rec.predicted_class,
      };
    });
  }, [timelineRecords]);

  const modalityPills = [
    { key: "all", label: t("history.filterAll", "All Modalities") },
    { key: "blood", label: t("history.filterBlood", "Blood Smear") },
    { key: "lung", label: t("history.filterLung", "Lung X-Ray") },
  ];

  return (
    <div className="page">
      <div className="page-header page-header--split">
        <div>
          <h2>{t("history.title", "Prediction History")}</h2>
          <p>{t("history.subtitle", "Review past blood smear and chest X-ray evaluations, patient timelines, and reports.")}</p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
          <div style={{ position: "relative", minWidth: "min(100%, 300px)", flex: "1 1 300px" }}>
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
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t("history.searchPlaceholder", "Search name, phone, or disease...")}
              aria-label={t("history.searchPlaceholder", "Search name, phone, or disease")}
              style={{ paddingLeft: "36px" }}
            />
          </div>

          <button
            type="button"
            className="secondary-btn"
            onClick={exportCsv}
            disabled={filteredPredictions.length === 0}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
            </svg>
            {t("history.exportCsv", "Export CSV")}
          </button>
        </div>
      </div>

      {/* Modality & Risk Filter Bar */}
      <div className="filter-bar">
        <div className="filter-pills" role="group" aria-label="Modality filter">
          {modalityPills.map((pill) => {
            const active = modalityFilter === pill.key;
            return (
              <button
                key={pill.key}
                type="button"
                aria-pressed={active}
                className={active ? "filter-pill active" : "filter-pill"}
                onClick={() => setModalityFilter(pill.key)}
              >
                {pill.label}
              </button>
            );
          })}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
          <label htmlFor="risk-filter" style={{ fontSize: "0.84rem", color: "var(--muted)", fontWeight: 600 }}>
            {t("history.riskFilterLabel", "Risk Level")}
          </label>
          <select
            id="risk-filter"
            value={riskFilter}
            onChange={(e) => setRiskFilter(e.target.value)}
            style={{ width: "auto", minWidth: "145px", minHeight: "40px", padding: "7px 12px" }}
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
        <div className="error-box" role="alert">{error}</div>
      ) : predictions.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: "44px 20px" }}>
          <p style={{ margin: "0 0 16px", color: "var(--muted)", fontSize: "0.95rem" }}>
            {t("history.empty", "No predictions recorded yet.")}
          </p>
          <Link to="/upload" className="primary-btn">
            {t("history.uploadFirst", "Upload first sample")}
          </Link>
        </div>
      ) : filteredPredictions.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: "40px 20px" }}>
          <p style={{ margin: "0 0 14px", color: "var(--muted)" }}>
            {t("history.noMatches", "No records match the current search or filters.")}
          </p>
          {hasActiveFilters && (
            <button type="button" className="secondary-btn" onClick={clearFilters}>
              {t("history.clearFilters", "Clear filters")}
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="card card--flush">
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>{t("history.colPatient", "Patient")}</th>
                    <th>{t("history.colPhone", "Phone")}</th>
                    <th>{t("history.colDisease", "Modality")}</th>
                    <th>{t("history.colClass", "Result")}</th>
                    <th>{t("history.colConfidence", "Confidence")}</th>
                    <th>{t("history.colCertainty", "Certainty")}</th>
                    <th>{t("history.colRisk", "Risk")}</th>
                    <th>{t("history.colTime", "Timestamp")}</th>
                    <th>{t("history.colActions", "Actions")}</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedPredictions.map((item) => {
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
                      <tr key={item.id}>
                        <td style={{ fontWeight: 600, color: "var(--heading)" }}>
                          {patientDisplay}
                        </td>
                        <td>
                          {hasValidPhone ? (
                            <button
                              type="button"
                              className="phone-link-btn"
                              onClick={() => openTimeline(phoneDisplay, patientDisplay)}
                              title={t("history.viewTimeline", "View patient longitudinal timeline")}
                            >
                              {phoneDisplay}
                            </button>
                          ) : (
                            <span style={{ color: "var(--muted)" }}>N/A</span>
                          )}
                        </td>
                        <td>{item.predicted_disease}</td>
                        <td style={{ fontWeight: 600, color: "var(--heading)" }}>{item.predicted_class}</td>
                        <td className="tabular-nums">{formatConfidence(item.confidence)}</td>
                        <td>{item.certainty}</td>
                        <td>
                          <span className={getRiskBadgeClass(item.risk_level)}>
                            {item.risk_level}
                          </span>
                        </td>
                        <td className="tabular-nums" style={{ fontSize: "0.82rem", color: "var(--muted)", whiteSpace: "nowrap" }}>
                          {formatDate(item.created_at)}
                        </td>
                        <td>
                          <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                            {hasValidPhone && (
                              <button
                                type="button"
                                onClick={() => openTimeline(phoneDisplay, patientDisplay)}
                                className="action-pill-btn action-pill-btn--teal"
                              >
                                {t("history.timelineBtn", "Timeline")}
                              </button>
                            )}
                            {reportHref && (
                              <a
                                href={reportHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="action-pill-btn action-pill-btn--green"
                              >
                                {t("history.viewReport", "Report")}
                              </a>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {totalPages > 1 && (
            <div className="pagination-bar">
              <span className="tabular-nums" style={{ fontSize: "0.85rem", color: "var(--muted)" }}>
                {t("history.showing", "Showing")} {(safePage - 1) * PAGE_SIZE + 1}–
                {Math.min(safePage * PAGE_SIZE, filteredPredictions.length)} {t("history.of", "of")}{" "}
                {filteredPredictions.length}
              </span>
              <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={safePage <= 1}
                  className="secondary-btn secondary-btn--sm"
                >
                  {t("history.prev", "Previous")}
                </button>
                <span className="tabular-nums" style={{ fontSize: "0.85rem", fontWeight: 600 }}>
                  {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={safePage >= totalPages}
                  className="secondary-btn secondary-btn--sm"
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
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="patient-timeline-title"
          onClick={closeTimeline}
        >
          <div className="modal-card modal-card--wide" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h3 id="patient-timeline-title">
                  {t("history.timelineTitle", "Patient Longitudinal Timeline")}
                </h3>
                <p style={{ margin: "4px 0 0", fontSize: "0.88rem", color: "var(--muted)" }}>
                  {timelinePatientName} — <code>{timelinePhone}</code>
                </p>
              </div>
              <button
                type="button"
                className="icon-btn"
                onClick={closeTimeline}
                aria-label={t("common.close", "Close")}
              >
                <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {timelineLoading ? (
              <div className="loader-wrap">
                <div className="spinner-glow" />
                <div className="loading-text">{t("history.loadingTimeline", "Loading patient history...")}</div>
              </div>
            ) : timelineError ? (
              <div className="error-box" role="alert">{timelineError}</div>
            ) : timelineRecords.length === 0 ? (
              <p style={{ color: "var(--muted)", margin: 0 }}>
                {t("history.noTimeline", "No longitudinal records found for this patient.")}
              </p>
            ) : (
              <div style={{ display: "grid", gap: "18px" }}>
                <div className="inset-panel">
                  <div style={{ fontSize: "0.88rem", fontWeight: 700, marginBottom: "10px", color: "var(--heading)" }}>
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
                          borderColor: "var(--border-strong)",
                          borderRadius: "10px",
                          color: "var(--text)",
                          fontSize: "0.82rem",
                        }}
                        formatter={(val, name) => [
                          `${val}%`,
                          name === "confidence"
                            ? t("common.confidence", "Confidence")
                            : t("history.riskIndex", "Risk Index"),
                        ]}
                      />
                      <Line
                        type="monotone"
                        dataKey="confidence"
                        name="confidence"
                        stroke="var(--primary)"
                        strokeWidth={2.5}
                        dot={{ r: 4 }}
                        activeDot={{ r: 6 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="riskScore"
                        name="riskScore"
                        stroke="var(--warning)"
                        strokeWidth={2}
                        strokeDasharray="4 4"
                        dot={{ r: 3 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                <div className="recent-list">
                  {timelineRecords.map((rec) => (
                    <div key={rec.id} className="inset-panel" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
                      <div>
                        <div style={{ fontWeight: 700, color: "var(--heading)", fontSize: "0.92rem" }}>
                          {rec.predicted_disease} — {rec.predicted_class}
                        </div>
                        <div className="tabular-nums" style={{ fontSize: "0.8rem", color: "var(--muted)", marginTop: "2px" }}>
                          {formatDate(rec.created_at)} | {t("common.confidence", "Confidence")}: {formatConfidence(rec.confidence)}
                        </div>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <span className={getRiskBadgeClass(rec.risk_level)}>{rec.risk_level}</span>
                        {rec.report_url && (
                          <a
                            href={resolveServerUrl(rec.report_url)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="action-pill-btn action-pill-btn--green"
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
