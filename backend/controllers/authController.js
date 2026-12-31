const jwt = require("jsonwebtoken");
const { OAuth2Client } = require("google-auth-library");
const User = require("../models/User");

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const signToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: "7d" });

// POST /api/auth/google
const googleAuth = async (req, res) => {
  try {
    const { credential } = req.body;
    if (!credential) {
      return res.status(400).json({ message: "Google credential is required" });
    }

    const ticket = await client.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();

    const googleId = payload.sub;
    const email = payload.email?.toLowerCase();
    const name = payload.name || email?.split("@")[0] || "User";
    const avatar = payload.picture || "";

    if (!email || !payload.email_verified) {
      return res.status(400).json({ message: "Google email is not verified" });
    }

    let user = await User.findOne({ $or: [{ googleId }, { email }] });
    if (!user) {
      user = await User.create({
        name,
        email,
        googleId,
        avatar,
        baseCurrency: "INR",
      });
    } else if (!user.googleId) {
      user.googleId = googleId;
      user.avatar = avatar || user.avatar;
      await user.save();
    }

    const token = signToken(user._id);
    return res.status(200).json({
      message: "Authenticated with Google",
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
        baseCurrency: user.baseCurrency,
      },
    });
  } catch (error) {
    return res.status(401).json({ message: "Invalid Google token", error: error.message });
  }
};

// GET /api/auth/me
const getMe = async (req, res) => {
  return res.status(200).json({ user: req.user });
};

module.exports = { googleAuth, getMe };