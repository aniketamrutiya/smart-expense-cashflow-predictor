const Budget = require("../models/Budget");
const Transaction = require("../models/Transaction");

const getMonthRange = (monthStr) => {
  // Expected format: "YYYY-MM"
  if (monthStr && /^\d{4}-\d{2}$/.test(monthStr)) {
    const [yearStr, monthStrPart] = monthStr.split("-");
    const year = Number(yearStr);
    const monthIndex = Number(monthStrPart) - 1;
    if (monthIndex >= 0 && monthIndex <= 11) {
      return {
        start: new Date(Date.UTC(year, monthIndex, 1, 0, 0, 0, 0)),
        end: new Date(Date.UTC(year, monthIndex + 1, 1, 0, 0, 0, 0)),
      };
    }
  }

  const now = new Date();
  const year = now.getUTCFullYear();
  const monthIndex = now.getUTCMonth();
  return {
    start: new Date(Date.UTC(year, monthIndex, 1, 0, 0, 0, 0)),
    end: new Date(Date.UTC(year, monthIndex + 1, 1, 0, 0, 0, 0)),
  };
};

// GET /api/budgets?month=YYYY-MM
const getBudgetsWithStatus = async (req, res) => {
  try {
    const { start, end } = getMonthRange(req.query.month);

    const [budgets, spendAgg] = await Promise.all([
      Budget.find({ user: req.user._id }).sort({ category: 1 }),
      Transaction.aggregate([
        {
          $match: {
            user: req.user._id,
            type: "expense",
            transactionDate: { $gte: start, $lt: end },
          },
        },
        {
          $group: {
            _id: "$category",
            spent: { $sum: "$baseAmount" },
          },
        },
      ]),
    ]);

    const spendMap = new Map(
      spendAgg.map((row) => [String(row._id || "").toLowerCase(), Number(row.spent) || 0])
    );

    const items = budgets.map((b) => {
      const spent = Number((spendMap.get(b.category.toLowerCase()) || 0).toFixed(2));
      const limit = Number(b.monthlyLimit) || 0;
      const usagePercent = limit > 0 ? Number(((spent / limit) * 100).toFixed(1)) : 0;

      let status = "ok";
      if (spent >= limit) status = "exceeded";
      else if (usagePercent >= b.alertThreshold) status = "warning";

      return {
        _id: b._id,
        category: b.category,
        monthlyLimit: limit,
        baseCurrency: b.baseCurrency || req.user.baseCurrency || "INR",
        alertThreshold: b.alertThreshold,
        spent,
        remaining: Number((limit - spent).toFixed(2)),
        usagePercent,
        status,
      };
    });

    const alerts = items.filter((i) => i.status !== "ok");

    return res.status(200).json({ budgets: items, alerts });
  } catch (error) {
    return res.status(500).json({ message: "Failed to load budgets", error: error.message });
  }
};

// POST /api/budgets (create or update category budget)
const upsertBudget = async (req, res) => {
  try {
    const { category, monthlyLimit, alertThreshold = 80 } = req.body;
    const limitNum = Number(monthlyLimit);
    const thresholdNum = Number(alertThreshold);

    if (!category || !Number.isFinite(limitNum) || limitNum <= 0) {
      return res
        .status(400)
        .json({ message: "category and positive monthlyLimit are required" });
    }

    const normalizedCategory = String(category).trim();
    const budget = await Budget.findOneAndUpdate(
      { user: req.user._id, category: normalizedCategory },
      {
        $set: {
          monthlyLimit: limitNum,
          alertThreshold: Number.isFinite(thresholdNum) ? thresholdNum : 80,
          baseCurrency: req.user.baseCurrency || "INR",
        },
      },
      {
        returnDocument: "after",
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    );

    return res.status(200).json({ budget });
  } catch (error) {
    return res.status(500).json({ message: "Failed to save budget", error: error.message });
  }
};

// DELETE /api/budgets/:id
const deleteBudget = async (req, res) => {
  try {
    const deleted = await Budget.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    });
    if (!deleted) {
      return res.status(404).json({ message: "Budget not found" });
    }
    return res.status(200).json({ message: "Budget deleted" });
  } catch (error) {
    return res.status(500).json({ message: "Failed to delete budget", error: error.message });
  }
};

module.exports = { getBudgetsWithStatus, upsertBudget, deleteBudget };