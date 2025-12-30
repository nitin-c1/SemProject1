// backend/routes/lost.routes.js
import express from "express";
import { createLost, getLostItems, getLostById, deleteLost } from "../controller/lost.controller.js";
import { verifyToken } from "../middleware/auth.middleware.js";
import upload from "../middleware/upload.middleware.js";

const router = express.Router();

router.post("/", verifyToken, upload.single("image"), createLost);
router.get("/", getLostItems);
router.get("/:id", getLostById);
router.delete("/:id", verifyToken, deleteLost);

export default router;
