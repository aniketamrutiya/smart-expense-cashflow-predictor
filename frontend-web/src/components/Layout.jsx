import { NavLink } from "react-router-dom";
import { LayoutDashboard, ArrowLeftRight, LogOut } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Layout({ children }) {
  const { user, logout } = useAuth();

  const navStyle = ({ isActive }) => ({
    display: "flex",
    alignItems: "center",
    gap: 10,
    padding: "10px 12px",
    borderRadius: 8,
    textDecoration: "none",
    fontSize: 14,
    fontWeight: 500,
    color: isActive ? "#0f172a" : "#475569",
    background: isActive ? "#e2e8f0" : "transparent",
  });

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "#f8fafc", color: "#0f172a" }}>
      <aside
        style={{
          width: 240,
          background: "#ffffff",
          borderRight: "1px solid #e2e8f0",
          padding: 20,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
        }}
      >
        <div>
          <div style={{ marginBottom: 24 }}>
            <div style={{ fontSize: 16, fontWeight: 700 }}>Smart Expense</div>
            <div style={{ fontSize: 12, color: "#64748b" }}>
              Base: {user?.baseCurrency || "INR"}
            </div>
          </div>

          <nav style={{ display: "grid", gap: 6 }}>
            <NavLink to="/" end style={navStyle}>
              <LayoutDashboard size={18} />
              Dashboard
            </NavLink>
            <NavLink to="/transactions" style={navStyle}>
              <ArrowLeftRight size={18} />
              Transactions
            </NavLink>
          </nav>
        </div>

        <div style={{ borderTop: "1px solid #e2e8f0", paddingTop: 16 }}>
          <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>{user?.name}</div>
          <button
            onClick={logout}
            style={{
              width: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              padding: "8px 12px",
              borderRadius: 8,
              border: "1px solid #cbd5e1",
              background: "#ffffff",
              color: "#0f172a",
              cursor: "pointer",
            }}
          >
            <LogOut size={16} />
            Logout
          </button>
        </div>
      </aside>

      <main style={{ flex: 1, padding: 28, maxWidth: 1180, margin: "0 auto" }}>
        {children}
      </main>
    </div>
  );
}