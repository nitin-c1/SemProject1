// backend/routes/adminauth.routes.js
import express from "express";
import Admin from "../model/admin.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const router = express.Router();

// ADMIN LOGIN
router.post("/login", async (req, res) => {
  const { email, password } = req.body;

  const admin = await Admin.findOne({ email });
  if (!admin) {
    return res.status(401).json({ success: false });
  }

  const isMatch = await bcrypt.compare(password, admin.password);
  if (!isMatch) {
    return res.status(401).json({ success: false });
  }

  const token =jwt.sign(
  { userId: admin._id, role: "admin" }, // 🔥 id → userId
  process.env.JWT_SECRET,
  { expiresIn: "1d" }
);


  res.json({
    success: true,
    token
  });
});

export default router;
