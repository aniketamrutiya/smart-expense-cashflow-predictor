import { useEffect, useState } from "react";
import api from "../api/client";
import { useAuth } from "../context/AuthContext";
import Layout from "../components/Layout";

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

export default function TransactionsPage() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [type, setType] = useState("expense");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState(user?.baseCurrency || "INR");
  const [exchangeRate, setExchangeRate] = useState("1");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Travel");
  const [error, setError] = useState("");

  const baseCurrency = user?.baseCurrency || "INR";

  const loadTransactions = async () => {
    const { data } = await api.get("/api/transactions");
    setItems(data.transactions || []);
  };

  useEffect(() => {
    loadTransactions().catch(() => setError("Failed to load transactions"));
  }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await api.post("/api/transactions", {
        type,
        amount: Number(amount),
        currency,
        exchangeRate: currency === baseCurrency ? 1 : Number(exchangeRate),
        description,
        category,
      });
      setAmount("");
      setDescription("");
      await loadTransactions();
    } catch (err) {
      setError(err.response?.data?.message || "Could not save transaction");
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/api/transactions/${id}`);
      await loadTransactions();
    } catch (err) {
      setError(err.response?.data?.message || "Could not delete transaction");
    }
  };

  const totals = items.reduce(
    (acc, tx) => {
      if (tx.type === "income") acc.income += Number(tx.baseAmount) || 0;
      else acc.expense += Number(tx.baseAmount) || 0;
      return acc;
    },
    { income: 0, expense: 0 }
  );

  return (
    <Layout>
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ margin: 0, fontSize: 24 }}>Transactions</h1>
        <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: 14 }}>
          Add, review, and manage multi-currency entries in {baseCurrency}
        </p>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
          gap: 16,
          marginBottom: 20,
        }}
      >
        <div style={cardStyle}>
          <div style={{ fontSize: 12, color: "#64748b" }}>Income</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: "#15803d", marginTop: 4 }}>
            {totals.income.toFixed(2)} {baseCurrency}
          </div>
        </div>
        <div style={cardStyle}>
          <div style={{ fontSize: 12, color: "#64748b" }}>Expense</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: "#b91c1c", marginTop: 4 }}>
            {totals.expense.toFixed(2)} {baseCurrency}
          </div>
        </div>
        <div style={cardStyle}>
          <div style={{ fontSize: 12, color: "#64748b" }}>Balance</div>
          <div style={{ fontSize: 20, fontWeight: 700, marginTop: 4 }}>
            {(totals.income - totals.expense).toFixed(2)} {baseCurrency}
          </div>
        </div>
      </div>

      {error && <p style={{ color: "#b91c1c", marginBottom: 12 }}>{error}</p>}

      <div style={{ ...cardStyle, marginBottom: 20 }}>
        <h3 style={{ margin: "0 0 12px", fontSize: 16 }}>Add Transaction</h3>
        <form onSubmit={handleAdd} style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
          <select value={type} onChange={(e) => setType(e.target.value)} style={inputStyle}>
            <option value="expense">Expense</option>
            <option value="income">Income</option>
          </select>
          <input
            type="number"
            step="0.01"
            placeholder="Amount"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
            style={{ ...inputStyle, width: 120 }}
          />
          <select value={currency} onChange={(e) => setCurrency(e.target.value)} style={inputStyle}>
            <option value="INR">INR</option>
            <option value="USD">USD</option>
            <option value="EUR">EUR</option>
          </select>
          {currency !== baseCurrency && (
            <input
              type="number"
              step="0.0001"
              placeholder="Rate to base"
              value={exchangeRate}
              onChange={(e) => setExchangeRate(e.target.value)}
              required
              style={{ ...inputStyle, width: 120 }}
            />
          )}
          <input
            placeholder="Description (e.g., Bus pass)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
            style={{ ...inputStyle, flex: 1, minWidth: 180 }}
          />
          <input
            placeholder="Category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            style={{ ...inputStyle, width: 140 }}
          />
          <button
            type="submit"
            style={{
              padding: "8px 18px",
              borderRadius: 8,
              border: "none",
              background: "#0f172a",
              color: "#ffffff",
              fontWeight: 500,
              cursor: "pointer",
            }}
          >
            Add
          </button>
        </form>
      </div>

      <div style={cardStyle}>
        <h3 style={{ margin: "0 0 12px", fontSize: 16 }}>All Transactions</h3>
        {items.length === 0 ? (
          <p style={{ color: "#64748b", margin: 0 }}>No transactions yet.</p>
        ) : (
          <table width="100%" cellPadding="10" style={{ borderCollapse: "collapse", fontSize: 14 }}>
            <thead>
              <tr style={{ borderBottom: "1px solid #e2e8f0", textAlign: "left", color: "#64748b" }}>
                <th>Description</th>
                <th>Category</th>
                <th>Type</th>
                <th>Original</th>
                <th>Base ({baseCurrency})</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {items.map((tx) => (
                <tr key={tx._id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                  <td>{tx.description}</td>
                  <td>{tx.category}</td>
                  <td style={{ color: tx.type === "income" ? "#15803d" : "#b91c1c", fontWeight: 500 }}>
                    {tx.type}
                  </td>
                  <td>
                    {tx.amount} {tx.currency}
                  </td>
                  <td style={{ fontWeight: 600 }}>
                    {Number(tx.baseAmount).toFixed(2)} {tx.baseCurrency}
                  </td>
                  <td style={{ textAlign: "right" }}>
                    <button
                      onClick={() => handleDelete(tx._id)}
                      style={{
                        padding: "5px 10px",
                        borderRadius: 6,
                        border: "1px solid #fecaca",
                        background: "#fef2f2",
                        color: "#b91c1c",
                        cursor: "pointer",
                        fontSize: 13,
                      }}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </Layout>
  );
}