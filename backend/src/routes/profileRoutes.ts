
import { Router } from "express";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import db from "../config/db";
import authMiddleware from "../middleware/authMiddleware";

const router = Router();

// All profile routes require login
router.use(authMiddleware);

// Fetch logged-in user's profile
router.get("/", async (_req, res) => {
  try {
    const userId = Number(res.locals.userId);

    const [rows] = await db.query<RowDataPacket[]>(
      "SELECT * FROM profiles WHERE user_id = ? LIMIT 1",
      [userId]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Profile not found",
      });
    }

    return res.json({
      success: true,
      profile: rows[0],
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Unable to fetch profile",
    });
  }
});

// Save or update logged-in user's profile
router.post("/", async (req, res) => {
  try {
    const userId = Number(res.locals.userId);

    const {
      name,
      age,
      gender,
      height,
      weight,
      activity_level,
      goals,
      diet_preference,
    } = req.body;

    if (
      typeof name !== "string" ||
      !name.trim() ||
      !Number.isInteger(Number(age)) ||
      Number(age) < 18 ||
      Number(age) > 100 ||
      !Number.isFinite(Number(height)) ||
      Number(height) < 100 ||
      Number(height) > 250 ||
      !Number.isFinite(Number(weight)) ||
      Number(weight) < 25 ||
      Number(weight) > 350 ||
      !Array.isArray(goals) ||
      goals.length === 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide valid profile details",
      });
    }

    const values = [
      name.trim(),
      Number(age),
      gender || null,
      Number(height),
      Number(weight),
      activity_level || null,
      JSON.stringify(goals),
      diet_preference || null,
    ];

    const [existing] = await db.query<RowDataPacket[]>(
      "SELECT id FROM profiles WHERE user_id = ? LIMIT 1",
      [userId]
    );

    let profileId: number;
    let message: string;

    if (existing.length > 0) {
      profileId = Number(existing[0].id);

      await db.execute<ResultSetHeader>(
        `UPDATE profiles SET
          name = ?,
          age = ?,
          gender = ?,
          height = ?,
          weight = ?,
          activity_level = ?,
          goals = ?,
          diet_preference = ?
        WHERE id = ? AND user_id = ?`,
        [...values, profileId, userId]
      );

      message = "Profile updated successfully";
    } else {
      const [result] = await db.execute<ResultSetHeader>(
        `INSERT INTO profiles
        (name, age, gender, height, weight, activity_level,
         goals, diet_preference, user_id)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [...values, userId]
      );

      profileId = result.insertId;
      message = "Profile saved successfully";
    }

    return res.status(200).json({
      success: true,
      message,
      profileId,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Unable to save profile",
    });
  }
});

export default router;
