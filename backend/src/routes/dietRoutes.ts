
import { Router } from "express";
import type { RowDataPacket, ResultSetHeader } from "mysql2";
import db from "../config/db";
import authMiddleware from "../middleware/authMiddleware";

const router = Router();

// Login required
router.use(authMiddleware);

// GET: Load logged-in user's diet plan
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
      "SELECT * FROM diet_plans WHERE profile_id = ?",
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
      message: "Unable to load diet plan",
    });
  }
});

// POST: Save or update logged-in user's diet plan
router.post("/", async (req, res) => {
  try {
    const userId = Number(res.locals.userId);
    const { dietType, targetCalories, plan } = req.body;

    if (
      typeof dietType !== "string" ||
      !dietType.trim() ||
      !Number.isFinite(Number(targetCalories)) ||
      Number(targetCalories) <= 0 ||
      plan === undefined ||
      plan === null
    ) {
      return res.status(400).json({
        success: false,
        message: "Diet type, calories and plan are required",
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
      `INSERT INTO diet_plans
       (profile_id, diet_type, target_calories, plan)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
       diet_type = VALUES(diet_type),
       target_calories = VALUES(target_calories),
       plan = VALUES(plan)`,
      [
        profileId,
        dietType.trim(),
        Math.round(Number(targetCalories)),
        JSON.stringify(plan),
      ]
    );

    return res.json({
      success: true,
      message: "Diet plan saved successfully",
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Unable to save diet plan",
    });
  }
});

export default router;
