import { useEffect, useState } from "react";
import api from "../api/client";
import { useAuth } from "../context/AuthContext";

export default function TransactionsPage() {
  const { user, logout } = useAuth();
  const [items, setItems] = useState([]);
  const [type, setType] = useState("expense");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState(user?.baseCurrency || "INR");
  const [exchangeRate, setExchangeRate] = useState("1");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Travel");
  const [error, setError] = useState("");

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
        exchangeRate: currency === user?.baseCurrency ? 1 : Number(exchangeRate),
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
    await api.delete(`/api/transactions/${id}`);
    await loadTransactions();
  };

  const totals = items.reduce(
    (acc, tx) => {
      if (tx.type === "income") acc.income += tx.baseAmount;
      else acc.expense += tx.baseAmount;
      return acc;
    },
    { income: 0, expense: 0 }
  );

  return (
    <div style={{ maxWidth: 900, margin: "32px auto", padding: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h2>Smart Expense — {user?.name}</h2>
        <button onClick={logout}>Logout</button>
      </div>

      <div style={{ display: "flex", gap: 24, margin: "16px 0" }}>
        <div>Income: <strong>{totals.income.toFixed(2)} {user?.baseCurrency}</strong></div>
        <div>Expense: <strong>{totals.expense.toFixed(2)} {user?.baseCurrency}</strong></div>
        <div>Balance: <strong>{(totals.income - totals.expense).toFixed(2)} {user?.baseCurrency}</strong></div>
      </div>

      {error && <p style={{ color: "#b91c1c" }}>{error}</p>}

      <form onSubmit={handleAdd} style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 24 }}>
        <select value={type} onChange={(e) => setType(e.target.value)}>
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
        />
        <select value={currency} onChange={(e) => setCurrency(e.target.value)}>
          <option value="INR">INR</option>
          <option value="USD">USD</option>
          <option value="EUR">EUR</option>
        </select>
        {currency !== user?.baseCurrency && (
          <input
            type="number"
            step="0.0001"
            placeholder="Rate to base"
            value={exchangeRate}
            onChange={(e) => setExchangeRate(e.target.value)}
            required
          />
        )}
        <input
          placeholder="Description (e.g., Bus pass)"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          required
        />
        <input
          placeholder="Category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        />
        <button type="submit">Add</button>
      </form>

      <table width="100%" cellPadding="8" style={{ borderCollapse: "collapse" }}>
        <thead>
          <tr style={{ borderBottom: "1px solid #ddd", textAlign: "left" }}>
            <th>Description</th>
            <th>Category</th>
            <th>Type</th>
            <th>Original</th>
            <th>Base ({user?.baseCurrency})</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {items.map((tx) => (
            <tr key={tx._id} style={{ borderBottom: "1px solid #eee" }}>
              <td>{tx.description}</td>
              <td>{tx.category}</td>
              <td>{tx.type}</td>
              <td>{tx.amount} {tx.currency}</td>
              <td>{tx.baseAmount} {tx.baseCurrency}</td>
              <td><button onClick={() => handleDelete(tx._id)}>Delete</button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}