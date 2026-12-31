import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { GoogleLogin } from "@react-oauth/google";
import { useAuth } from "../context/AuthContext";

export default function LoginPage() {
  const { loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState("");

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#f8fafc",
        padding: 16,
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 380,
          padding: 28,
          textAlign: "center",
          background: "#ffffff",
          borderRadius: 12,
          border: "1px solid #e2e8f0",
          boxShadow: "0 1px 3px rgba(15, 23, 42, 0.06)",
        }}
      >
        <h2 style={{ margin: "0 0 8px", color: "#0f172a" }}>Smart Expense</h2>
        <p style={{ color: "#64748b", fontSize: 14, margin: "0 0 24px" }}>
          Sign in directly with your Google account
        </p>

        {error && <p style={{ color: "#b91c1c", fontSize: 13, marginBottom: 16 }}>{error}</p>}

        <div style={{ display: "flex", justifyContent: "center" }}>
          <GoogleLogin
            onSuccess={async (res) => {
              try {
                await loginWithGoogle(res.credential);
                navigate("/");
              } catch (err) {
                setError(err.response?.data?.message || "Google login failed");
              }
            }}
            onError={() => setError("Google login cancelled or failed")}
          />
        </div>
      </div>
    </div>
  );
}