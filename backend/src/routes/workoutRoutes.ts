
import { Router } from "express";
import type { RowDataPacket, ResultSetHeader } from "mysql2";
import db from "../config/db";
import authMiddleware from "../middleware/authMiddleware";

const router = Router();

// Login required for all workout routes
router.use(authMiddleware);

// GET: Load logged-in user's workout history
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

    const [workouts] = await db.query<RowDataPacket[]>(
      `SELECT * FROM workout_logs
       WHERE profile_id = ?
       ORDER BY workout_date DESC, id DESC`,
      [profileId]
    );

    return res.json({
      success: true,
      workouts,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Unable to load workouts",
    });
  }
});

// POST: Save workout for logged-in user
router.post("/", async (req, res) => {
  try {
    const userId = Number(res.locals.userId);

    const {
      workoutDate,
      exerciseName,
      sets,
      reps,
      durationMinutes,
      notes,
    } = req.body;

    if (
      !workoutDate ||
      typeof exerciseName !== "string" ||
      !exerciseName.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Workout date and exercise name are required",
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
      `INSERT INTO workout_logs
       (profile_id, workout_date, exercise_name, sets, reps,
        duration_minutes, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        profileId,
        workoutDate,
        exerciseName.trim(),
        Math.max(0, Number(sets) || 0),
        Math.max(0, Number(reps) || 0),
        Math.max(0, Number(durationMinutes) || 0),
        notes || null,
      ]
    );

    return res.status(201).json({
      success: true,
      message: "Workout saved successfully",
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Unable to save workout",
    });
  }
});

// DELETE: Delete only the logged-in user's workout
router.delete("/:id", async (req, res) => {
  try {
    const userId = Number(res.locals.userId);
    const workoutId = Number(req.params.id);

    if (!Number.isInteger(workoutId) || workoutId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid workout ID",
      });
    }

    const [profiles] = await db.query<RowDataPacket[]>(
      "SELECT id FROM profiles WHERE user_id = ? LIMIT 1",
      [userId]
    );

    if (!profiles.length) {
      return res.status(404).json({
        success: false,
        message: "Profile not found",
      });
    }

    const profileId = Number(profiles[0].id);

    const [result] = await db.query<ResultSetHeader>(
      "DELETE FROM workout_logs WHERE id = ? AND profile_id = ?",
      [workoutId, profileId]
    );

    if (!result.affectedRows) {
      return res.status(404).json({
        success: false,
        message: "Workout not found",
      });
    }

    return res.json({
      success: true,
      message: "Workout deleted successfully",
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete workout",
    });
  }
});

export default router;
