import React, { useState, useEffect } from "react";
import { api } from "../api/client";
import { useLanguage } from "../utils/i18n";

const PALETTE = {
  total: "#0891b2",    // Clinical Teal
  malaria: "#dc2626",  // Diagnostic Red
  anemia: "#d97706",   // Clinical Amber
  leukemia: "#4f46e5", // Indigo
  lung: "#059669"      // Diagnostic Emerald
};

export default function StatsCards() {
  const { t } = useLanguage();
  const [stats, setStats] = useState({
    total_predictions: 0,
    malaria_cases: 0,
    anemia_cases: 0,
    leukemia_cases: 0,
    lung_cases: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const response = await api.get("/admin/summary");
      const data = response.data || {};
      const computedTotal =
        data.total_predictions ??
        (data.malaria_cases || 0) +
          (data.anemia_cases || 0) +
          (data.leukemia_cases || 0) +
          (data.lung_cases || 0);

      setStats({
        total_predictions: computedTotal,
        malaria_cases: data.malaria_cases || 0,
        anemia_cases: data.anemia_cases || 0,
        leukemia_cases: data.leukemia_cases || 0,
        lung_cases: data.lung_cases || 0
      });
    } catch (err) {
      console.error("Error fetching stats:", err);
    } finally {
      setLoading(false);
    }
  };

  const items = [
    {
      key: "total",
      title: t("stats.totalTests", "Total Diagnostic Tests"),
      value: stats.total_predictions,
      color: PALETTE.total
    },
    {
      key: "malaria",
      title: t("stats.malariaCases", "Malaria Smears"),
      value: stats.malaria_cases,
      color: PALETTE.malaria
    },
    {
      key: "anemia",
      title: t("stats.anemiaCases", "Anemia Smears"),
      value: stats.anemia_cases,
      color: PALETTE.anemia
    },
    {
      key: "leukemia",
      title: t("stats.leukemiaCases", "Leukemia Smears"),
      value: stats.leukemia_cases,
      color: PALETTE.leukemia
    },
    {
      key: "lung",
      title: t("stats.lungCases", "Lung X-Ray Scans"),
      value: stats.lung_cases,
      color: PALETTE.lung
    }
  ];

  if (loading) {
    return (
      <div className="stats-grid" aria-busy="true">
        {items.map((item) => (
          <div
            className="card stat-card"
            key={item.key}
            style={{ borderLeft: `3px solid ${item.color}`, minHeight: "92px" }}
          >
            <div className="muted">{item.title}</div>
            <div className="stat-value" style={{ opacity: 0.4 }}>—</div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="stats-grid">
      {items.map((item, index) => (
        <div
          className="card stat-card"
          key={item.key}
          style={{
            animation: "fadeUp 0.4s ease-out both",
            animationDelay: `${index * 0.06}s`,
            borderLeft: `3px solid ${item.color}`
          }}
        >
          <div
            className="muted"
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              fontSize: "0.85rem",
              fontWeight: 600
            }}
          >
            <span
              aria-hidden="true"
              style={{
                width: "8px",
                height: "8px",
                borderRadius: "50%",
                backgroundColor: item.color,
                flexShrink: 0
              }}
            />
            {item.title}
          </div>
          <div className="stat-value">{item.value}</div>
        </div>
      ))}
    </div>
  );
}
