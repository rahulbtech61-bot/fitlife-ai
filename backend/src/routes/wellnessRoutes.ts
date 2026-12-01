import { Router } from "express";
import { RowDataPacket, ResultSetHeader } from "mysql2";
import db from "../config/db";
import authMiddleware from "../middleware/authMiddleware";

const router = Router();

router.use(authMiddleware);

async function getProfileId(userId: number): Promise<number | null> {
  const [rows] = await db.query<RowDataPacket[]>(
    "SELECT id FROM profiles WHERE user_id = ? LIMIT 1",
    [userId]
  );

  return rows.length ? Number(rows[0].id) : null;
}

// GET: Today's wellness data, goals and last 7 days
router.get("/", async (_req, res) => {
  try {
    const profileId = await getProfileId(res.locals.userId);

    if (!profileId) {
      return res.status(404).json({
        success: false,
        message: "Profile not found. Please save your profile first.",
      });
    }

    const [todayRows] = await db.query<RowDataPacket[]>(
      `SELECT id, log_date, water_ml, calories_consumed,
       sleep_hours, steps, notes
       FROM wellness_logs
       WHERE profile_id = ? AND log_date = CURDATE()
       LIMIT 1`,
      [profileId]
    );

    const [goalRows] = await db.query<RowDataPacket[]>(
      `SELECT water_target_ml, calories_target,
       sleep_target_hours, steps_target
       FROM wellness_goals WHERE profile_id = ? LIMIT 1`,
      [profileId]
    );

    const [weeklyRows] = await db.query<RowDataPacket[]>(
      `SELECT id, log_date, water_ml, calories_consumed,
       sleep_hours, steps
       FROM wellness_logs
       WHERE profile_id = ?
       AND log_date >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
       AND log_date <= CURDATE()
       ORDER BY log_date ASC`,
      [profileId]
    );

    return res.json({
      success: true,
      log: todayRows[0] || {
        water_ml: 0,
        calories_consumed: 0,
        sleep_hours: 0,
        steps: 0,
        notes: "",
      },
      goals: goalRows[0] || {
        water_target_ml: 3000,
        calories_target: 2000,
        sleep_target_hours: 8,
        steps_target: 8000,
      },
      weekly: weeklyRows,
    });
  } catch (error) {
    console.error("Wellness GET error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to load wellness data.",
    });
  }
});

// POST: Save or update daily wellness log
router.post("/log", async (req, res) => {
  try {
    const profileId = await getProfileId(res.locals.userId);

    if (!profileId) {
      return res.status(404).json({
        success: false,
        message: "Profile not found.",
      });
    }

    const {
      log_date,
      water_ml,
      calories_consumed,
      sleep_hours,
      steps,
      notes,
    } = req.body;

    if (
      typeof log_date !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(log_date) ||
      !Number.isInteger(water_ml) || water_ml < 0 || water_ml > 20000 ||
      !Number.isInteger(calories_consumed) || calories_consumed < 0 || calories_consumed > 20000 ||
      typeof sleep_hours !== "number" || !Number.isFinite(sleep_hours) || sleep_hours < 0 || sleep_hours > 24 ||
      !Number.isInteger(steps) || steps < 0 || steps > 200000 ||
      (notes !== undefined && (typeof notes !== "string" || notes.length > 500))
    ) {
      return res.status(400).json({
        success: false,
        message: "Please enter valid wellness values.",
      });
    }

    const dateParts = log_date.split("-").map(Number);
    const checkDate = new Date(Date.UTC(dateParts[0], dateParts[1] - 1, dateParts[2]));

    if (
      checkDate.getUTCFullYear() !== dateParts[0] ||
      checkDate.getUTCMonth() !== dateParts[1] - 1 ||
      checkDate.getUTCDate() !== dateParts[2]
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid log date.",
      });
    }

    await db.query<ResultSetHeader>(
      `INSERT INTO wellness_logs
       (profile_id, log_date, water_ml, calories_consumed, sleep_hours, steps, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
       water_ml = VALUES(water_ml),
       calories_consumed = VALUES(calories_consumed),
       sleep_hours = VALUES(sleep_hours),
       steps = VALUES(steps),
       notes = VALUES(notes)`,
      [
        profileId,
        log_date,
        water_ml,
        calories_consumed,
        sleep_hours,
        steps,
        notes || null,
      ]
    );

    return res.json({
      success: true,
      message: "Daily wellness data saved successfully.",
    });
  } catch (error) {
    console.error("Wellness POST error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to save wellness data.",
    });
  }
});

// PUT: Save daily wellness goals
router.put("/goals", async (req, res) => {
  try {
    const profileId = await getProfileId(res.locals.userId);

    if (!profileId) {
      return res.status(404).json({
        success: false,
        message: "Profile not found.",
      });
    }

    const {
      water_target_ml,
      calories_target,
      sleep_target_hours,
      steps_target,
    } = req.body;

    if (
      !Number.isInteger(water_target_ml) || water_target_ml < 250 || water_target_ml > 10000 ||
      !Number.isInteger(calories_target) || calories_target < 500 || calories_target > 10000 ||
      typeof sleep_target_hours !== "number" || !Number.isFinite(sleep_target_hours) || sleep_target_hours < 1 || sleep_target_hours > 24 ||
      !Number.isInteger(steps_target) || steps_target < 0 || steps_target > 100000
    ) {
      return res.status(400).json({
        success: false,
        message: "Please enter valid daily goals.",
      });
    }

    await db.query<ResultSetHeader>(
      `INSERT INTO wellness_goals
       (profile_id, water_target_ml, calories_target, sleep_target_hours, steps_target)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
       water_target_ml = VALUES(water_target_ml),
       calories_target = VALUES(calories_target),
       sleep_target_hours = VALUES(sleep_target_hours),
       steps_target = VALUES(steps_target)`,
      [
        profileId,
        water_target_ml,
        calories_target,
        sleep_target_hours,
        steps_target,
      ]
    );

    return res.json({
      success: true,
      message: "Wellness goals saved successfully.",
    });
  } catch (error) {
    console.error("Wellness goals error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to save wellness goals.",
    });
  }
});

export default router;
