# Smart Expense & Cash-Flow Anomaly Predictor

A full-stack personal finance tracker with Google OAuth sign-in, multi-currency `INR` normalization, monthly category budgets with alerts, and a Python FastAPI ML microservice that flags unusual spending spikes.

## Tech Stack
- **Frontend:** React (Vite), Recharts, `@react-oauth/google`, Axios
- **Backend:** Node.js, Express, MongoDB Atlas (Mongoose), JWT, `google-auth-library`
- **ML Service:** Python, FastAPI, Uvicorn, NumPy, scikit-learn (`IsolationForest` + z-score fallback)

## Project Structure
```text
smart-expense-cashflow-predictor/
├── frontend-web/   # React Vite dashboard & transactions UI (:5173)
├── backend/        # Express REST API & ML proxy (:5000)
└── ml-service/     # FastAPI anomaly detection service (:8000)