import { Router } from "express";
import { RowDataPacket } from "mysql2";
import db from "../config/db";
import authMiddleware from "../middleware/authMiddleware";

const router = Router();

router.use(authMiddleware);

router.get("/", async (req, res) => {
  try {
    const profileRows = await db.query<RowDataPacket[]>(
      "SELECT id FROM profiles WHERE user_id = ? LIMIT 1",
      [res.locals.userId]
    );

    const profiles = profileRows[0];

    if (!profiles.length) {
      return res.status(404).json({
        success: false,
        message: "Profile not found.",
      });
    }

    const profileId = Number(profiles[0].id);
    const period = req.query.period === "month" ? "month" : "week";
    const days = period === "month" ? 30 : 7;

    const [wellnessRows] = await db.query<RowDataPacket[]>(
      `SELECT
        log_date,
        water_ml,
        calories_consumed,
        sleep_hours,
        steps
       FROM wellness_logs
       WHERE profile_id = ?
       AND log_date >= DATE_SUB(CURDATE(), INTERVAL ${days - 1} DAY)
       AND log_date <= CURDATE()
       ORDER BY log_date ASC`,
      [profileId]
    );

    const [weightRows] = await db.query<RowDataPacket[]>(
      `SELECT log_date, weight
       FROM weight_logs
       WHERE profile_id = ?
       AND log_date >= DATE_SUB(CURDATE(), INTERVAL ${days - 1} DAY)
       AND log_date <= CURDATE()
       ORDER BY log_date ASC`,
      [profileId]
    );

    const [goalRows] = await db.query<RowDataPacket[]>(
      `SELECT water_target_ml, calories_target,
       sleep_target_hours, steps_target
       FROM wellness_goals
       WHERE profile_id = ? LIMIT 1`,
      [profileId]
    );

    const total = wellnessRows.length;

    const sum = (key: string) =>
      wellnessRows.reduce(
        (value, row) => value + Number(row[key] || 0),
        0
      );

    const averages = {
      water: total ? Math.round(sum("water_ml") / total) : 0,
      calories: total ? Math.round(sum("calories_consumed") / total) : 0,
      sleep: total ? Number((sum("sleep_hours") / total).toFixed(1)) : 0,
      steps: total ? Math.round(sum("steps") / total) : 0,
    };

    const firstWeight = weightRows.length
      ? Number(weightRows[0].weight)
      : null;

    const latestWeight = weightRows.length
      ? Number(weightRows[weightRows.length - 1].weight)
      : null;

    return res.json({
      success: true,
      period,
      days,
      summary: {
        loggedDays: total,
        totalWater: sum("water_ml"),
        totalCalories: sum("calories_consumed"),
        totalSteps: sum("steps"),
        averageSleep: averages.sleep,
        averages,
        weightChange:
          firstWeight !== null && latestWeight !== null
            ? Number((latestWeight - firstWeight).toFixed(2))
            : null,
        startingWeight: firstWeight,
        currentWeight: latestWeight,
      },
      goals: goalRows[0] || {
        water_target_ml: 3000,
        calories_target: 2000,
        sleep_target_hours: 8,
        steps_target: 8000,
      },
      wellness: wellnessRows,
      weightHistory: weightRows,
    });
  } catch (error) {
    console.error("Reports API error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to generate reports.",
    });
  }
});

export default router;
