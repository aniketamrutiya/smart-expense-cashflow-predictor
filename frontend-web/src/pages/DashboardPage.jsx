import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import api from "../api/client";
import { useAuth } from "../context/AuthContext";
import Layout from "../components/Layout";
import BudgetsPanel from "../components/BudgetsPanel";
import AnomaliesPanel from "../components/AnomaliesPanel";

const cardStyle = {
  background: "#ffffff",
  border: "1px solid #e2e8f0",
  borderRadius: 12,
  padding: 18,
  boxShadow: "0 1px 2px rgba(15, 23, 42, 0.04)",
};

export default function DashboardPage() {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    api
      .get("/api/transactions")
      .then(({ data }) => {
        if (active) setTransactions(data.transactions || []);
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || "Failed to load dashboard data");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const baseCurrency = user?.baseCurrency || "INR";

  const { totals, cashFlowData, categoryData, recent } = useMemo(() => {
    let income = 0;
    let expense = 0;
    const byDate = {};
    const byCategory = {};

    const sorted = [...transactions].sort(
      (a, b) => new Date(a.transactionDate) - new Date(b.transactionDate)
    );

    for (const tx of sorted) {
      const val = Number(tx.baseAmount) || 0;
      const day = (tx.transactionDate || tx.createdAt || "").slice(0, 10) || "Unknown";

      if (!byDate[day]) byDate[day] = { date: day, income: 0, expense: 0 };

      if (tx.type === "income") {
        income += val;
        byDate[day].income += val;
      } else {
        expense += val;
        byDate[day].expense += val;
        const cat = tx.category || "Uncategorized";
        byCategory[cat] = (byCategory[cat] || 0) + val;
      }
    }

    const catList = Object.entries(byCategory)
      .map(([category, total]) => ({ category, total: Number(total.toFixed(2)) }))
      .sort((a, b) => b.total - a.total);

    const recentList = [...transactions]
      .sort((a, b) => new Date(b.transactionDate) - new Date(a.transactionDate))
      .slice(0, 5);

    return {
      totals: { income, expense, net: income - expense },
      cashFlowData: Object.values(byDate),
      categoryData: catList,
      recent: recentList,
    };
  }, [transactions]);

  return (
    <Layout>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 20,
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: 24 }}>Dashboard</h1>
          <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: 14 }}>
            Cash-flow & category breakdown in {baseCurrency}
          </p>
        </div>
        <Link
          to="/transactions"
          style={{
            padding: "9px 14px",
            borderRadius: 8,
            background: "#0f172a",
            color: "#ffffff",
            textDecoration: "none",
            fontSize: 14,
            fontWeight: 500,
          }}
        >
          Manage Transactions
        </Link>
      </div>

      {error && <p style={{ color: "#b91c1c" }}>{error}</p>}
      {loading ? (
        <p style={{ color: "#64748b" }}>Loading charts...</p>
      ) : (
        <>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
              gap: 16,
              marginBottom: 20,
            }}
          >
            <div style={cardStyle}>
              <div style={{ fontSize: 12, color: "#64748b" }}>Total Income</div>
              <div style={{ fontSize: 22, fontWeight: 700, color: "#15803d", marginTop: 6 }}>
                {totals.income.toFixed(2)} {baseCurrency}
              </div>
            </div>
            <div style={cardStyle}>
              <div style={{ fontSize: 12, color: "#64748b" }}>Total Expense</div>
              <div style={{ fontSize: 22, fontWeight: 700, color: "#b91c1c", marginTop: 6 }}>
                {totals.expense.toFixed(2)} {baseCurrency}
              </div>
            </div>
            <div style={cardStyle}>
              <div style={{ fontSize: 12, color: "#64748b" }}>Net Cash Flow</div>
              <div style={{ fontSize: 22, fontWeight: 700, marginTop: 6 }}>
                {totals.net.toFixed(2)} {baseCurrency}
              </div>
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "2fr 1fr",
              gap: 16,
              marginBottom: 20,
            }}
          >
            <div style={cardStyle}>
              <h3 style={{ margin: "0 0 12px", fontSize: 16 }}>Cash-Flow Over Time</h3>
              <div style={{ height: 280 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={cashFlowData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Area type="monotone" dataKey="income" stroke="#16a34a" fill="#bbf7d0" />
                    <Area type="monotone" dataKey="expense" stroke="#dc2626" fill="#fecaca" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div style={cardStyle}>
              <h3 style={{ margin: "0 0 12px", fontSize: 16 }}>Expenses by Category</h3>
              <div style={{ height: 280 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categoryData} layout="vertical" margin={{ left: 12 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis type="number" tick={{ fontSize: 12 }} />
                    <YAxis type="category" dataKey="category" width={90} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="total" fill="#0f172a" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div style={cardStyle}>
            <h3 style={{ margin: "0 0 12px", fontSize: 16 }}>Recent Transactions</h3>
            {recent.length === 0 ? (
              <p style={{ color: "#64748b", margin: 0 }}>No transactions yet.</p>
            ) : (
              <table width="100%" cellPadding="8" style={{ borderCollapse: "collapse", fontSize: 14 }}>
                <thead>
                  <tr
                    style={{
                      borderBottom: "1px solid #e2e8f0",
                      textAlign: "left",
                      color: "#64748b",
                    }}
                  >
                    <th>Description</th>
                    <th>Category</th>
                    <th>Type</th>
                    <th style={{ textAlign: "right" }}>Base Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.map((tx) => (
                    <tr key={tx._id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                      <td>{tx.description}</td>
                      <td>{tx.category}</td>
                      <td>{tx.type}</td>
                      <td style={{ textAlign: "right", fontWeight: 600 }}>
                        {Number(tx.baseAmount).toFixed(2)} {tx.baseCurrency}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div style={{ marginTop: 20, display: "grid", gap: 20 }}>
            <BudgetsPanel baseCurrency={baseCurrency} refreshKey={transactions.length} />
            <AnomaliesPanel baseCurrency={baseCurrency} refreshKey={transactions.length} />
          </div>
        </>
      )}
    </Layout>
  );
}