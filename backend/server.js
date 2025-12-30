import cors from "cors";
import express from "express";
import dotenv from "dotenv";
import connectDB from "./config/db.js";
import userRoutes from "./routes/user.routes.js";
import lostRoutes from "./routes/lost.routes.js";
import foundRoutes from "./routes/found.routes.js";
import adminRoutes from "./routes/admin.routes.js";
import path from "path";
import { fileURLToPath } from "url";
import adminAuthRoutes from "./routes/adminauth.routes.js";


dotenv.config();
connectDB();

const app = express();
app.use(express.json());
app.use(cors({
  origin: ["http://127.0.0.1:5500", "http://localhost:5500"],
  methods: "GET,POST,PUT,DELETE,PATCH",
  credentials: true
}));
app.use("/uploads", express.static("uploads")); // 🔥 MUST



// serve uploads
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
app.use("/uploads", express.static(path.join(__dirname, "uploads")));
// routes
app.use("/api/users", userRoutes);
app.use("/api/lost", lostRoutes);
app.use("/api/found", foundRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/admin-auth", adminAuthRoutes);

app.get("/", (req, res) => res.send("Lost & Found Backend is running"));

const PORT = 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));


export default app;
