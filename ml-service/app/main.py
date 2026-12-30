from typing import Literal
from fastapi import FastAPI
from pydantic import BaseModel, Field
import numpy as np
from sklearn.ensemble import IsolationForest

app = FastAPI(title="Smart Expense Anomaly Service")


class TransactionPoint(BaseModel):
    id: str | None = None
    amount: float = Field(gt=0)
    category: str = "General"
    type: Literal["income", "expense"] = "expense"


class AnalyzeRequest(BaseModel):
    transactions: list[TransactionPoint]


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/analyze-anomalies")
def analyze_anomalies(req: AnalyzeRequest):
    expenses = [t for t in req.transactions if t.type == "expense"]
    if len(expenses) < 4:
        return {"anomalies": [], "total_analyzed": len(expenses)}

    amounts = np.array([[float(t.amount)] for t in expenses], dtype=float)
    flat = amounts.flatten()
    mean = float(np.mean(flat))
    std = float(np.std(flat))

    if len(expenses) >= 8 and std > 0:
        model = IsolationForest(contamination=0.15, random_state=42)
        preds = model.fit_predict(amounts)
        flags = [p == -1 and amt > mean for p, amt in zip(preds, flat)]
    else:
        flags = [
            (std > 0 and (amt - mean) / std >= 1.8)
            for amt in flat
        ]

    anomalies = []
    for tx, amt, is_anom in zip(expenses, flat, flags):
        if is_anom:
            ratio = round(amt / mean, 2) if mean > 0 else 0.0
            anomalies.append({
                "id": tx.id,
                "category": tx.category,
                "amount": amt,
                "baseline_mean": round(mean, 2),
                "ratio_to_mean": ratio,
                "reason": f"{ratio}x above your average expense",
            })

    return {
        "anomalies": anomalies,
        "total_analyzed": len(expenses),
        "baseline_mean": round(mean, 2),
    }