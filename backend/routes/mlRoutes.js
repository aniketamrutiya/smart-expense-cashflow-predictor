const express = require("express");
const { protect } = require("../middleware/authMiddleware");
const Transaction = require("../models/Transaction");

const router = express.Router();

router.get("/anomalies", protect, async (req, res) => {
  try {
    const mlUrl = process.env.ML_SERVICE_URL || "http://localhost:8000";
    const txs = await Transaction.find({ user: req.user._id }).lean();

    const payload = {
      transactions: txs.map((t) => ({
        id: String(t._id),
        amount: Number(t.baseAmount) || 0,
        category: t.category || "General",
        type: t.type === "income" ? "income" : "expense",
      })),
    };

    const response = await fetch(`${mlUrl}/analyze-anomalies`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      return res.status(502).json({ message: "ML service returned an error" });
    }

    const data = await response.json();
    return res.status(200).json(data);
  } catch (error) {
    return res.status(503).json({ message: "ML service unavailable", error: error.message });
  }
});

module.exports = router;