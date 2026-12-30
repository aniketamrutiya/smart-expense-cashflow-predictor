import { useEffect, useState } from "react";
import api from "../api/client";

const cardStyle = {
  background: "#ffffff",
  border: "1px solid #e2e8f0",
  borderRadius: 12,
  padding: 18,
  boxShadow: "0 1px 2px rgba(15, 23, 42, 0.04)",
};

export default function AnomaliesPanel({ baseCurrency = "INR", refreshKey = 0 }) {
  const [data, setData] = useState({ anomalies: [], total_analyzed: 0, baseline_mean: 0 });
  const [statusNote, setStatusNote] = useState("");

  useEffect(() => {
    let active = true;
    api
      .get("/api/ml/anomalies")
      .then(({ data: res }) => {
        if (!active) return;
        setData({
          anomalies: res.anomalies || [],
          total_analyzed: res.total_analyzed || 0,
          baseline_mean: res.baseline_mean || 0,
        });
        setStatusNote("");
      })
      .catch(() => {
        if (active) setStatusNote("Anomaly service offline (start uvicorn on :8000)");
      });
    return () => {
      active = false;
    };
  }, [refreshKey]);

  return (
    <div style={cardStyle}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 10,
        }}
      >
        <h3 style={{ margin: 0, fontSize: 16 }}>Cash-Flow Anomaly Alerts</h3>
        <span style={{ fontSize: 12, color: "#64748b" }}>
          {data.anomalies.length} flagged / {data.total_analyzed} expenses
        </span>
      </div>

      {statusNote ? (
        <p style={{ color: "#64748b", fontSize: 13, margin: 0 }}>{statusNote}</p>
      ) : data.anomalies.length === 0 ? (
        <p style={{ color: "#64748b", fontSize: 14, margin: 0 }}>
          No unusual spending spikes detected yet.
        </p>
      ) : (
        <div style={{ display: "grid", gap: 8 }}>
          {data.anomalies.map((item, idx) => (
            <div
              key={item.id || idx}
              style={{
                background: "#fffbeb",
                border: "1px solid #fde68a",
                color: "#92400e",
                borderRadius: 8,
                padding: "10px 12px",
                fontSize: 13,
                display: "flex",
                justifyContent: "space-between",
                gap: 12,
              }}
            >
              <div>
                <strong>{item.category}</strong> — {item.reason}
              </div>
              <div style={{ fontWeight: 600, whiteSpace: "nowrap" }}>
                {Number(item.amount).toFixed(2)} {baseCurrency}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}