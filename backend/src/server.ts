
import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import db from "./config/db";
import authRoutes from "./routes/authRoutes";
import profileRoutes from "./routes/profileRoutes";
import bodyAnalysisRoutes from "./routes/bodyAnalysisRoutes";
import dietRoutes from "./routes/dietRoutes";
import workoutRoutes from "./routes/workoutRoutes";
import skincareRoutes from "./routes/skincareRoutes";
import haircareRoutes from "./routes/haircareRoutes";
import progressRoutes from "./routes/progressRoutes";
import wellnessRoutes from "./routes/wellnessRoutes";
import reportsRoutes from "./routes/reportsRoutes";

dotenv.config();

const app = express();

const allowedOrigins = [
  "http://localhost:3000",
  "http://localhost:8081",
  "http://127.0.0.1:8081",
  "https://fitlife-ai-flame.vercel.app",

  ...(process.env.FRONTEND_URL || "")
    .split(",")
    .map((url) => url.trim().replace(/\/+$/, ""))
    .filter(Boolean),
];

const corsOptions: cors.CorsOptions = {
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    console.error("Blocked CORS origin:", origin);
    return callback(new Error("Not allowed by CORS"));
  },
  methods: ["GET", "HEAD", "PUT", "PATCH", "POST", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
};

app.use(cors(corsOptions));

app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/profiles", profileRoutes);
app.use("/api/body-analysis", bodyAnalysisRoutes);
app.use("/api/diet", dietRoutes);
app.use("/api/workouts", workoutRoutes);
app.use("/api/skincare", skincareRoutes);
app.use("/api/haircare", haircareRoutes);
app.use("/api/progress", progressRoutes);
app.use("/api/wellness", wellnessRoutes);
app.use("/api/reports", reportsRoutes);

app.get("/", (_req, res) => {
  res.json({
    success: true,
    message: "FitLife AI Backend is running!",
  });
});

app.get("/api/health", async (_req, res) => {
  try {
    await db.query("SELECT 1");

    return res.json({
      success: true,
      message: "Backend and MySQL connected successfully",
    });
  } catch (error) {
    console.error("Health check error:", error);

    return res.status(500).json({
      success: false,
      message: "Database connection failed",
    });
  }
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`FitLife AI Backend running on port ${PORT}`);
});
