
import { Router } from "express";
import type { RowDataPacket, ResultSetHeader } from "mysql2";
import db from "../config/db";
import authMiddleware from "../middleware/authMiddleware";

const router = Router();

router.use(authMiddleware);

// GET: Load logged-in user's skincare plan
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
      "SELECT * FROM skincare_plans WHERE profile_id = ?",
      [profileId]
    );

    return res.json({
      success: true,
      plan: plans.length ? plans[0] : null,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Unable to load skincare plan",
    });
  }
});

// POST: Save or update logged-in user's skincare plan
router.post("/", async (req, res) => {
  try {
    const userId = Number(res.locals.userId);

    const {
      skinType,
      concerns,
      sensitive,
      sunscreen,
      completed,
      routineVisible,
    } = req.body;

    if (
      typeof skinType !== "string" ||
      !skinType.trim() ||
      !Array.isArray(concerns) ||
      !Array.isArray(completed)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid skincare plan data",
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
      `INSERT INTO skincare_plans
       (profile_id, skin_type, concerns, is_sensitive,
        sunscreen_usage, completed_tasks, routine_visible)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
       skin_type = VALUES(skin_type),
       concerns = VALUES(concerns),
       is_sensitive = VALUES(is_sensitive),
       sunscreen_usage = VALUES(sunscreen_usage),
       completed_tasks = VALUES(completed_tasks),
       routine_visible = VALUES(routine_visible)`,
      [
        profileId,
        skinType.trim(),
        JSON.stringify(concerns),
        Boolean(sensitive),
        sunscreen || "Sometimes",
        JSON.stringify(completed),
        Boolean(routineVisible),
      ]
    );

    return res.json({
      success: true,
      message: "Skincare plan saved successfully",
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Unable to save skincare plan",
    });
  }
});

export default router;
