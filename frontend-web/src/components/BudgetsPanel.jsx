import { useEffect, useState } from "react";
import api from "../api/client";

const cardStyle = {
  background: "#ffffff",
  border: "1px solid #e2e8f0",
  borderRadius: 12,
  padding: 18,
  boxShadow: "0 1px 2px rgba(15, 23, 42, 0.04)",
};

const inputStyle = {
  padding: "8px 10px",
  borderRadius: 8,
  border: "1px solid #cbd5e1",
  fontSize: 14,
  background: "#ffffff",
  color: "#0f172a",
};

export default function BudgetsPanel({ baseCurrency = "INR", refreshKey = 0 }) {
  const [budgets, setBudgets] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [category, setCategory] = useState("Travel");
  const [monthlyLimit, setMonthlyLimit] = useState("");
  const [alertThreshold, setAlertThreshold] = useState("80");
  const [error, setError] = useState("");

  const loadBudgets = async () => {
    const { data } = await api.get("/api/budgets");
    setBudgets(data.budgets || []);
    setAlerts(data.alerts || []);
  };

  useEffect(() => {
    loadBudgets().catch(() => setError("Failed to load budgets"));
  }, [refreshKey]);

  const handleSave = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await api.post("/api/budgets", {
        category,
        monthlyLimit: Number(monthlyLimit),
        alertThreshold: Number(alertThreshold),
      });
      setMonthlyLimit("");
      await loadBudgets();
    } catch (err) {
      setError(err.response?.data?.message || "Could not save budget");
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/api/budgets/${id}`);
      await loadBudgets();
    } catch (err) {
      setError(err.response?.data?.message || "Could not delete budget");
    }
  };

  return (
    <div style={cardStyle}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <h3 style={{ margin: 0, fontSize: 16 }}>Monthly Budgets & Alerts</h3>
        <span style={{ fontSize: 12, color: "#64748b" }}>
          {alerts.length} active {alerts.length === 1 ? "alert" : "alerts"}
        </span>
      </div>

      {alerts.length > 0 && (
        <div
          style={{
            background: "#fef2f2",
            border: "1px solid #fecaca",
            color: "#991b1b",
            borderRadius: 8,
            padding: "10px 12px",
            fontSize: 13,
            marginBottom: 14,
          }}
        >
          {alerts.map((a) => (
            <div key={a._id}>
              <strong>{a.category}</strong> is at {a.usagePercent}% ({a.spent} / {a.monthlyLimit} {baseCurrency}) —{" "}
              {a.status === "exceeded" ? "Budget exceeded" : "Near limit"}
            </div>
          ))}
        </div>
      )}

      <form onSubmit={handleSave} style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
        <input
          placeholder="Category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          required
          style={{ ...inputStyle, width: 140 }}
        />
        <input
          type="number"
          step="0.01"
          placeholder={`Limit (${baseCurrency})`}
          value={monthlyLimit}
          onChange={(e) => setMonthlyLimit(e.target.value)}
          required
          style={{ ...inputStyle, width: 140 }}
        />
        <input
          type="number"
          min="1"
          max="100"
          placeholder="Alert %"
          value={alertThreshold}
          onChange={(e) => setAlertThreshold(e.target.value)}
          style={{ ...inputStyle, width: 95 }}
        />
        <button
          type="submit"
          style={{
            padding: "8px 14px",
            borderRadius: 8,
            border: "none",
            background: "#0f172a",
            color: "#ffffff",
            fontWeight: 500,
            cursor: "pointer",
          }}
        >
          Save Budget
        </button>
      </form>

      {error && <p style={{ color: "#b91c1c", fontSize: 13, marginTop: 0 }}>{error}</p>}

      {budgets.length === 0 ? (
        <p style={{ color: "#64748b", margin: 0, fontSize: 14 }}>No category budgets set yet.</p>
      ) : (
        <div style={{ display: "grid", gap: 12 }}>
          {budgets.map((b) => {
            const pct = Math.min(Number(b.usagePercent) || 0, 100);
            const barColor =
              b.status === "exceeded" ? "#dc2626" : b.status === "warning" ? "#d97706" : "#0f172a";

            return (
              <div key={b._id} style={{ borderTop: "1px solid #f1f5f9", paddingTop: 10 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 14, marginBottom: 6 }}>
                  <strong>{b.category}</strong>
                  <span style={{ color: "#475569" }}>
                    {Number(b.spent).toFixed(2)} / {Number(b.monthlyLimit).toFixed(2)} {baseCurrency} ({b.usagePercent}%)
                  </span>
                </div>
                <div style={{ height: 8, background: "#e2e8f0", borderRadius: 999, overflow: "hidden" }}>
                  <div style={{ width: `${pct}%`, height: "100%", background: barColor }} />
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", marginTop: 6, fontSize: 12, color: "#64748b" }}>
                  <span>Remaining: {Number(b.remaining).toFixed(2)} {baseCurrency}</span>
                  <button
                    onClick={() => handleDelete(b._id)}
                    style={{
                      border: "none",
                      background: "transparent",
                      color: "#b91c1c",
                      cursor: "pointer",
                      padding: 0,
                    }}
                  >
                    Remove
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}