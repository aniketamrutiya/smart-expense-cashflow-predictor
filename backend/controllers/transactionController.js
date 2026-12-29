const mongoose = require("mongoose");
const Transaction = require("../models/Transaction");
const User = require("../models/User");

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

// POST /api/transactions
const createTransaction = async (req, res) => {
  try {
    const {
      type,
      amount,
      currency,
      exchangeRate,
      exchangeRateDate,
      description,
      merchant,
      category,
      predictedCategory,
      categorySource,
      source,
      transactionDate,
      notes,
    } = req.body;

    if (!["income", "expense"].includes(type)) {
      return res.status(400).json({ message: "type must be 'income' or 'expense'" });
    }

    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({ message: "amount must be a positive number" });
    }

    if (!description || !description.trim()) {
      return res.status(400).json({ message: "description is required" });
    }

    const user = await User.findById(req.user.id).select("baseCurrency");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const txCurrency = (currency || user.baseCurrency || "INR").toUpperCase();
    const baseCurrency = (user.baseCurrency || "INR").toUpperCase();

    const rate = txCurrency === baseCurrency ? 1 : Number(exchangeRate);
    if (!Number.isFinite(rate) || rate <= 0) {
      return res.status(400).json({
        message: "Provide a valid positive exchangeRate when currency differs from baseCurrency",
      });
    }

    const baseAmount = Number((numericAmount * rate).toFixed(2));

    const transaction = await Transaction.create({
      userId: req.user.id,
      type,
      amount: numericAmount,
      currency: txCurrency,
      baseAmount,
      baseCurrency,
      exchangeRate: rate,
      exchangeRateDate: exchangeRateDate ? new Date(exchangeRateDate) : new Date(),
      description: description.trim(),
      merchant: merchant ? merchant.trim() : "",
      category: category ? category.trim() : "Uncategorized",
      predictedCategory: predictedCategory ? predictedCategory.trim() : null,
      categorySource: categorySource === "model" ? "model" : "user",
      source: source === "import" ? "import" : "manual",
      transactionDate: transactionDate ? new Date(transactionDate) : new Date(),
      notes: notes ? notes.trim() : "",
    });

    res.status(201).json({ message: "Transaction created", transaction });
  } catch (error) {
    res.status(500).json({ message: "Failed to create transaction", error: error.message });
  }
};

// GET /api/transactions
const getTransactions = async (req, res) => {
  try {
    const { type, category, from, to, search } = req.query;
    const filter = { userId: req.user.id };

    if (type && ["income", "expense"].includes(type)) {
      filter.type = type;
    }

    if (category) {
      filter.category = category;
    }

    if (from || to) {
      filter.transactionDate = {};
      if (from) filter.transactionDate.$gte = new Date(from);
      if (to) filter.transactionDate.$lte = new Date(to);
    }

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), "i");
      filter.$or = [{ description: regex }, { merchant: regex }, { notes: regex }];
    }

    const transactions = await Transaction.find(filter).sort({ transactionDate: -1, createdAt: -1 });
    res.status(200).json({ count: transactions.length, transactions });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch transactions", error: error.message });
  }
};

// GET /api/transactions/:id
const getTransactionById = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid transaction ID" });
    }

    const transaction = await Transaction.findOne({
      _id: req.params.id,
      userId: req.user.id,
    });

    if (!transaction) {
      return res.status(404).json({ message: "Transaction not found" });
    }

    res.status(200).json({ transaction });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch transaction", error: error.message });
  }
};

// PUT /api/transactions/:id
const updateTransaction = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid transaction ID" });
    }

    const existing = await Transaction.findOne({
      _id: req.params.id,
      userId: req.user.id,
    });

    if (!existing) {
      return res.status(404).json({ message: "Transaction not found" });
    }

    const allowedFields = [
      "type",
      "amount",
      "currency",
      "exchangeRate",
      "description",
      "merchant",
      "category",
      "predictedCategory",
      "categorySource",
      "transactionDate",
      "notes",
    ];

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        existing[field] = req.body[field];
      }
    }

    if (req.body.currency) {
      existing.currency = String(req.body.currency).toUpperCase();
    }

    const nextAmount = Number(existing.amount);
    if (!Number.isFinite(nextAmount) || nextAmount <= 0) {
      return res.status(400).json({ message: "amount must be a positive number" });
    }

    const nextRate = existing.currency === existing.baseCurrency ? 1 : Number(existing.exchangeRate);
    if (!Number.isFinite(nextRate) || nextRate <= 0) {
      return res.status(400).json({ message: "exchangeRate must be a positive number" });
    }

    existing.amount = nextAmount;
    existing.exchangeRate = nextRate;
    existing.baseAmount = Number((nextAmount * nextRate).toFixed(2));

    await existing.save();
    res.status(200).json({ message: "Transaction updated", transaction: existing });
  } catch (error) {
    res.status(500).json({ message: "Failed to update transaction", error: error.message });
  }
};

// DELETE /api/transactions/:id
const deleteTransaction = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid transaction ID" });
    }

    const deleted = await Transaction.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.id,
    });

    if (!deleted) {
      return res.status(404).json({ message: "Transaction not found" });
    }

    res.status(200).json({ message: "Transaction deleted" });
  } catch (error) {
    res.status(500).json({ message: "Failed to delete transaction", error: error.message });
  }
};

module.exports = {
  createTransaction,
  getTransactions,
  getTransactionById,
  updateTransaction,
  deleteTransaction,
};