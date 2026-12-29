const mongoose = require("mongoose");

const transactionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ["income", "expense"],
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0.01,
    },
    currency: {
      type: String,
      required: true,
      uppercase: true,
      default: "INR",
    },
    baseAmount: {
      type: Number,
      required: true,
      min: 0.01,
    },
    baseCurrency: {
      type: String,
      required: true,
      uppercase: true,
      default: "INR",
    },
    exchangeRate: {
      type: Number,
      required: true,
      default: 1,
      min: 0,
    },
    exchangeRateDate: {
      type: Date,
      default: Date.now,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    merchant: {
      type: String,
      default: "",
      trim: true,
    },
    category: {
      type: String,
      default: "Uncategorized",
      trim: true,
    },
    predictedCategory: {
      type: String,
      default: null,
      trim: true,
    },
    categorySource: {
      type: String,
      enum: ["user", "model"],
      default: "user",
    },
    source: {
      type: String,
      enum: ["manual", "import"],
      default: "manual",
    },
    transactionDate: {
      type: Date,
      required: true,
      default: Date.now,
    },
    notes: {
      type: String,
      default: "",
      trim: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Transaction", transactionSchema);