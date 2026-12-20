import React, { useState, useEffect } from "react";
import { api } from "../api/client";
import { useLanguage } from "../utils/i18n";

const PALETTE = {
  total: "var(--primary)",
  malaria: "var(--mod-malaria)",
  anemia: "var(--mod-anemia)",
  leukemia: "var(--mod-leukemia)",
  lung: "var(--mod-lung)",
};

export default function StatsCards() {
  const { t } = useLanguage();
  const [stats, setStats] = useState({
    total_predictions: 0,
    malaria_cases: 0,
    anemia_cases: 0,
    leukemia_cases: 0,
    lung_cases: 0,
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
        lung_cases: data.lung_cases || 0,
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
      title: t("stats.totalTests", "Total Screenings"),
      value: stats.total_predictions,
      color: PALETTE.total,
    },
    {
      key: "malaria",
      title: t("stats.malariaCases", "Malaria Smears"),
      value: stats.malaria_cases,
      color: PALETTE.malaria,
    },
    {
      key: "anemia",
      title: t("stats.anemiaCases", "Anemia Smears"),
      value: stats.anemia_cases,
      color: PALETTE.anemia,
    },
    {
      key: "leukemia",
      title: t("stats.leukemiaCases", "Leukemia Smears"),
      value: stats.leukemia_cases,
      color: PALETTE.leukemia,
    },
    {
      key: "lung",
      title: t("stats.lungCases", "Lung X-Ray Scans"),
      value: stats.lung_cases,
      color: PALETTE.lung,
    },
  ];

  return (
    <div className="stats-grid" aria-busy={loading}>
      {items.map((item) => (
        <div className="stat-card" key={item.key}>
          <div className="stat-card__label">
            <span
              aria-hidden="true"
              className="stat-card__dot"
              style={{ backgroundColor: item.color }}
            />
            <span>{item.title}</span>
          </div>
          <div className={loading ? "stat-value stat-value--skeleton" : "stat-value"}>
            {loading ? "—" : item.value}
          </div>
        </div>
      ))}
    </div>
  );
}
