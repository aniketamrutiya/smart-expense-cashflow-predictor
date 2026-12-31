const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    googleId: { type: String, required: true, unique: true },
    avatar: { type: String, default: "" },
    baseCurrency: { type: String, default: "INR", uppercase: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);