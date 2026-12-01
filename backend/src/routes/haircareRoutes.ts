
import { Router } from "express";
import type { RowDataPacket, ResultSetHeader } from "mysql2";
import db from "../config/db";
import authMiddleware from "../middleware/authMiddleware";

const router = Router();

router.use(authMiddleware);

// GET: Load logged-in user's hair care plan
router.get("/", async (_req, res) => {
  try {
    const userId = Number(res.locals.userId);

    const [profiles] = await db.query<RowDataPacket[]>(
      "SELECT id FROM profiles WHERE user_id = ? LIMIT 1",
      [userId]
    );

    if (!profiles.length) {
      return res.status(404).json({
        success: false,
        message: "Please create your profile first",
      });
    }

    const profileId = Number(profiles[0].id);

    const [plans] = await db.query<RowDataPacket[]>(
      "SELECT * FROM haircare_plans WHERE profile_id = ?",
      [profileId]
    );

    return res.json({
      success: true,
      plan: plans.length ? plans[0] : null,
    });
  } catch (error) {
    console.error("Hair care fetch error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load hair care plan",
    });
  }
});

// POST: Save or update logged-in user's hair care plan
router.post("/", async (req, res) => {
  try {
    const userId = Number(res.locals.userId);

    const {
      hairType,
      scalpType,
      concerns,
      washFrequency,
      heatStyling,
      completed,
      routineVisible,
    } = req.body;

    if (
      typeof hairType !== "string" ||
      !hairType.trim() ||
      typeof scalpType !== "string" ||
      !scalpType.trim() ||
      !Array.isArray(concerns) ||
      !Array.isArray(completed)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid hair care plan data",
      });
    }

    const [profiles] = await db.query<RowDataPacket[]>(
      "SELECT id FROM profiles WHERE user_id = ? LIMIT 1",
      [userId]
    );

    if (!profiles.length) {
      return res.status(404).json({
        success: false,
        message: "Please create your profile first",
      });
    }

    const profileId = Number(profiles[0].id);

    await db.query<ResultSetHeader>(
      `INSERT INTO haircare_plans
       (
         profile_id,
         hair_type,
         scalp_type,
         concerns,
         wash_frequency,
         heat_styling,
         completed_tasks,
         routine_visible
       )
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         hair_type = VALUES(hair_type),
         scalp_type = VALUES(scalp_type),
         concerns = VALUES(concerns),
         wash_frequency = VALUES(wash_frequency),
         heat_styling = VALUES(heat_styling),
         completed_tasks = VALUES(completed_tasks),
         routine_visible = VALUES(routine_visible)`,
      [
        profileId,
        hairType.trim(),
        scalpType.trim(),
        JSON.stringify(concerns),
        washFrequency || "2-3 times a week",
        heatStyling || "Sometimes",
        JSON.stringify(completed),
        Boolean(routineVisible),
      ]
    );

    return res.json({
      success: true,
      message: "Hair care plan saved successfully",
    });
  } catch (error) {
    console.error("Hair care save error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to save hair care plan",
    });
  }
});

export default router;
