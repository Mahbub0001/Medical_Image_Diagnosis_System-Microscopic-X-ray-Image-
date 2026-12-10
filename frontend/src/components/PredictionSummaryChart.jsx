import React, { useState, useEffect } from "react";
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { api } from "../api/client";
import { useLanguage } from "../utils/i18n";

const DISEASE_COLORS = {
  Malaria: "#dc2626",       // Diagnostic Red
  Anemia: "#d97706",        // Clinical Amber
  Leukemia: "#4f46e5",      // Indigo
  "Lung X-Ray": "#059669",  // Diagnostic Emerald
  Normal: "#0891b2"         // Clinical Teal
};

const FALLBACK_COLORS = ["#0891b2", "#059669", "#d97706", "#dc2626", "#4f46e5"];

const getSliceColor = (name, index) => {
  if (DISEASE_COLORS[name]) return DISEASE_COLORS[name];
  const lower = (name || "").toLowerCase();
  if (lower.includes("malaria")) return DISEASE_COLORS.Malaria;
  if (lower.includes("anemia")) return DISEASE_COLORS.Anemia;
  if (lower.includes("leukemia")) return DISEASE_COLORS.Leukemia;
  if (lower.includes("lung") || lower.includes("x-ray")) return DISEASE_COLORS["Lung X-Ray"];
  return FALLBACK_COLORS[index % FALLBACK_COLORS.length];
};

export default function PredictionSummaryChart() {
  const { t } = useLanguage();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchChartData();
  }, []);

  const fetchChartData = async () => {
    try {
      const response = await api.get("/admin/summary");
      const summary = response.data || {};
      const chartData = [];

      if (summary.disease_breakdown && typeof summary.disease_breakdown === "object") {
        Object.entries(summary.disease_breakdown).forEach(([disease, count]) => {
          if (count > 0) {
            chartData.push({ name: disease, value: count });
          }
        });
      }

      if (chartData.length === 0) {
        const fallback = [
          { name: "Malaria", value: summary.malaria_cases || 0 },
          { name: "Anemia", value: summary.anemia_cases || 0 },
          { name: "Leukemia", value: summary.leukemia_cases || 0 },
          { name: "Lung X-Ray", value: summary.lung_cases || 0 }
        ].filter((d) => d.value > 0);
        setData(fallback);
      } else {
        setData(chartData);
      }
    } catch (err) {
      console.error("Error fetching chart data:", err);
      setData([]);
    } finally {
      setLoading(false);
    }
  };

  const title = t("chart.predictionSummary", "Modality & Disease Distribution");

  if (loading) {
    return (
      <div className="card chart-card" aria-busy="true">
        <h3>{title}</h3>
        <p style={{ color: "var(--muted)" }}>{t("common.loading", "Loading chart data...")}</p>
      </div>
    );
  }

  if (data.length === 0 || data.every((d) => d.value === 0)) {
    return (
      <div className="card chart-card">
        <h3>{title}</h3>
        <p style={{ color: "var(--muted)" }}>
          {t("chart.empty", "No predictions recorded yet. Run a diagnostic scan to view distribution.")}
        </p>
      </div>
    );
  }

  const total = data.reduce((sum, item) => sum + item.value, 0);

  return (
    <div className="card chart-card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: "8px" }}>
        <h3 style={{ margin: 0 }}>{title}</h3>
        <span style={{ fontSize: "0.8rem", color: "var(--muted)", fontWeight: 600 }}>
          {total} {t("chart.total", "total")}
        </span>
      </div>
      <div className="chart-wrap" role="img" aria-label={title}>
        <ResponsiveContainer width="100%" height={270}>
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="48%"
              innerRadius={52}
              outerRadius={84}
              paddingAngle={3}
            >
              {data.map((entry, index) => (
                <Cell
                  key={entry.name}
                  fill={getSliceColor(entry.name, index)}
                  stroke="var(--card-solid)"
                  strokeWidth={2}
                />
              ))}
            </Pie>
            <Tooltip
              formatter={(value, name) => [`${value} (${Math.round((value / total) * 100)}%)`, name]}
              contentStyle={{
                backgroundColor: "var(--card-solid)",
                borderColor: "var(--border)",
                borderRadius: "10px",
                color: "var(--text)",
                fontSize: "0.85rem"
              }}
              itemStyle={{ color: "var(--text)" }}
            />
            <Legend
              verticalAlign="bottom"
              height={36}
              iconType="circle"
              wrapperStyle={{ fontSize: "0.82rem", color: "var(--text)" }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
