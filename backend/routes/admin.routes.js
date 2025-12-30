import express from "express";
import { createMatch } from "../controller/admin.controller.js";

const router = express.Router();

router.post("/matches", createMatch);

export default router;
