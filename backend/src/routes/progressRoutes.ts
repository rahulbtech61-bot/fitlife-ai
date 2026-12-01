import { Router } from "express";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import db from "../config/db";
import authMiddleware from "../middleware/authMiddleware";

const router = Router();

router.use(authMiddleware);

async function getProfileId(userId: number): Promise<number | null> {
  const [profiles] = await db.query<RowDataPacket[]>(
    "SELECT id FROM profiles WHERE user_id = ? LIMIT 1",
    [userId]
  );

  return profiles.length ? Number(profiles[0].id) : null;
}

// GET: Progress history and target
router.get("/", async (_req, res) => {
  try {
    const userId = Number(res.locals.userId);
    const profileId = await getProfileId(userId);

    if (!profileId) {
      return res.status(404).json({
        success: false,
        message: "Please create your profile first",
      });
    }

    const [logs] = await db.query<RowDataPacket[]>(
      `SELECT id, weight, DATE_FORMAT(log_date, '%Y-%m-%d') AS log_date,
       notes, created_at
       FROM weight_logs
       WHERE profile_id = ?
       ORDER BY log_date ASC, id ASC`,
      [profileId]
    );

    const [goals] = await db.query<RowDataPacket[]>(
      "SELECT target_weight FROM progress_goals WHERE profile_id = ? LIMIT 1",
      [profileId]
    );

    const [profiles] = await db.query<RowDataPacket[]>(
      "SELECT weight, height FROM profiles WHERE id = ? LIMIT 1",
      [profileId]
    );

    return res.json({
      success: true,
      logs,
      targetWeight: goals.length ? Number(goals[0].target_weight) : null,
      profileWeight: profiles.length ? Number(profiles[0].weight) : null,
      height: profiles.length ? Number(profiles[0].height) : null,
    });
  } catch (error) {
    console.error("Progress GET error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to load progress",
    });
  }
});

// POST: Save a weight entry
router.post("/weight", async (req, res) => {
  try {
    const userId = Number(res.locals.userId);
    const profileId = await getProfileId(userId);

    if (!profileId) {
      return res.status(404).json({
        success: false,
        message: "Please create your profile first",
      });
    }

    const weight = Number(req.body.weight);
    const logDate = req.body.logDate;
    const notes = typeof req.body.notes === "string"
      ? req.body.notes.trim().slice(0, 500)
      : null;

    if (!Number.isFinite(weight) || weight < 25 || weight > 350) {
      return res.status(400).json({
        success: false,
        message: "Weight must be between 25 and 350 kg",
      });
    }

    if (
      typeof logDate !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(logDate) ||
      !Number.isFinite(Date.parse(`${logDate}T00:00:00Z`)) ||
      new Date(`${logDate}T00:00:00Z`).toISOString().slice(0, 10) !== logDate
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid date",
      });
    }

    await db.execute<ResultSetHeader>(
      `INSERT INTO weight_logs (profile_id, weight, log_date, notes)
       VALUES (?, ?, ?, ?)`,
      [profileId, weight, logDate, notes || null]
    );

    return res.status(201).json({
      success: true,
      message: "Weight entry saved successfully",
    });
  } catch (error) {
    console.error("Progress POST error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to save weight entry",
    });
  }
});

// PUT: Save or update target weight
router.put("/goal", async (req, res) => {
  try {
    const userId = Number(res.locals.userId);
    const profileId = await getProfileId(userId);
    const targetWeight = Number(req.body.targetWeight);

    if (!profileId) {
      return res.status(404).json({
        success: false,
        message: "Please create your profile first",
      });
    }

    if (!Number.isFinite(targetWeight) || targetWeight < 25 || targetWeight > 350) {
      return res.status(400).json({
        success: false,
        message: "Target weight must be between 25 and 350 kg",
      });
    }

    await db.execute<ResultSetHeader>(
      `INSERT INTO progress_goals (profile_id, target_weight)
       VALUES (?, ?)
       ON DUPLICATE KEY UPDATE target_weight = VALUES(target_weight)`,
      [profileId, targetWeight]
    );

    return res.json({
      success: true,
      message: "Target weight updated successfully",
    });
  } catch (error) {
    console.error("Progress goal error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to update target weight",
    });
  }
});

// DELETE: Remove only the logged-in user's weight entry
router.delete("/weight/:id", async (req, res) => {
  try {
    const userId = Number(res.locals.userId);
    const profileId = await getProfileId(userId);
    const id = Number(req.params.id);

    if (!profileId) {
      return res.status(404).json({
        success: false,
        message: "Profile not found",
      });
    }

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid weight entry ID",
      });
    }

    const [result] = await db.execute<ResultSetHeader>(
      "DELETE FROM weight_logs WHERE id = ? AND profile_id = ?",
      [id, profileId]
    );

    if (!result.affectedRows) {
      return res.status(404).json({
        success: false,
        message: "Weight entry not found",
      });
    }

    return res.json({
      success: true,
      message: "Weight entry deleted successfully",
    });
  } catch (error) {
    console.error("Progress delete error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to delete weight entry",
    });
  }
});

export default router;
