import express from "express";
import { createFound, getFoundItems, getFoundById, deleteFound } from "../controller/found.controller.js";
import { verifyToken } from "../middleware/auth.middleware.js";
import upload from "../middleware/upload.middleware.js";

const router = express.Router();

router.post("/", verifyToken, upload.single("image"), createFound);
router.get("/", getFoundItems);
router.get("/:id", getFoundById);
router.delete("/:id", verifyToken, deleteFound);

export default router;
