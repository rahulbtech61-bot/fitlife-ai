
import { Router } from "express";
import type { RowDataPacket } from "mysql2";
import db from "../config/db";
import authMiddleware from "../middleware/authMiddleware";

const router = Router();

// Login required for all body analysis routes
router.use(authMiddleware);

router.get("/", async (_req, res) => {
  try {
    const userId = Number(res.locals.userId);

    // Fetch only the logged-in user's profile
    const [rows] = await db.query<RowDataPacket[]>(
      "SELECT * FROM profiles WHERE user_id = ? LIMIT 1",
      [userId]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Please create your profile first",
      });
    }

    const profile = rows[0];

    const age = Number(profile.age);
    const height = Number(profile.height);
    const weight = Number(profile.weight);
    const gender = String(profile.gender || "").toLowerCase();

    if (!height || !weight || !age) {
      return res.status(400).json({
        success: false,
        message: "Invalid profile measurements",
      });
    }

    const heightInMeters = height / 100;
    const bmi = weight / (heightInMeters * heightInMeters);

    let bmr: number;

    if (gender === "male") {
      bmr = 10 * weight + 6.25 * height - 5 * age + 5;
    } else {
      bmr = 10 * weight + 6.25 * height - 5 * age - 161;
    }

    const activityMultipliers: Record<string, number> = {
      sedentary: 1.2,
      light: 1.375,
      moderate: 1.55,
      moderately_active: 1.55,
      active: 1.725,
      very_active: 1.9,
    };

    const activity =
      activityMultipliers[String(profile.activity_level)] || 1.2;

    const tdee = bmr * activity;
    const weightLossCalories = tdee - 400;

    const protein = weight * 1.6;
    const fat = weight * 0.8;

    const carbs = Math.max(
      0,
      (weightLossCalories - protein * 4 - fat * 9) / 4
    );

    const water = weight * 35;

    let bmiCategory = "Normal weight";

    if (bmi < 18.5) {
      bmiCategory = "Underweight";
    } else if (bmi >= 25 && bmi < 30) {
      bmiCategory = "Overweight";
    } else if (bmi >= 30) {
      bmiCategory = "Obesity";
    }

    return res.json({
      success: true,
      profile: {
        name: profile.name,
        age,
        gender,
        height,
        weight,
      },
      analysis: {
        bmi: Number(bmi.toFixed(1)),
        bmiCategory,
        bmr: Math.round(bmr),
        tdee: Math.round(tdee),
        dailyCalories: Math.round(weightLossCalories),
        protein: Math.round(protein),
        carbs: Math.round(carbs),
        fat: Math.round(fat),
        water: Math.round(water),
      },
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Unable to calculate body analysis",
    });
  }
});

export default router;
