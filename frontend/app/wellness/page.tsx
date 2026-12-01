"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  ArrowUpRight,
  CheckCircle2,
  Droplets,
  Flame,
  Footprints,
  Moon,
  Save,
  Target,
  TrendingUp,
} from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { apiFetch } from "@/lib/api";

type WellnessLog = {
  id?: number;
  log_date?: string;
  water_ml: number;
  calories_consumed: number;
  sleep_hours: number;
  steps: number;
  notes?: string;
};

type WellnessGoals = {
  water_target_ml: number;
  calories_target: number;
  sleep_target_hours: number;
  steps_target: number;
};

type WeeklyLog = {
  id: number;
  log_date: string;
  water_ml: number;
  calories_consumed: number;
  sleep_hours: number;
  steps: number;
};

const defaultLog: WellnessLog = {
  water_ml: 0,
  calories_consumed: 0,
  sleep_hours: 0,
  steps: 0,
  notes: "",
};

const defaultGoals: WellnessGoals = {
  water_target_ml: 3000,
  calories_target: 2000,
  sleep_target_hours: 8,
  steps_target: 8000,
};

function todayDate() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function progressPercent(value: number, target: number) {
  if (!target) return 0;
  return Math.min(100, Math.round((value / target) * 100));
}

function formatDate(value: string) {
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
  });
}

export default function WellnessPage() {
  const [log, setLog] = useState<WellnessLog>(defaultLog);
  const [goals, setGoals] = useState<WellnessGoals>(defaultGoals);
  const [weekly, setWeekly] = useState<WeeklyLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingLog, setSavingLog] = useState(false);
  const [savingGoals, setSavingGoals] = useState(false);
  const [message, setMessage] = useState("");
  const [todayLabel, setTodayLabel] = useState("");
  const [error, setError] = useState("");

  const loadWellness = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await apiFetch("/wellness");
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load wellness data.");
      }

      setLog({
        water_ml: Number(data.log?.water_ml || 0),
        calories_consumed: Number(data.log?.calories_consumed || 0),
        sleep_hours: Number(data.log?.sleep_hours || 0),
        steps: Number(data.log?.steps || 0),
        notes: data.log?.notes || "",
      });

      setGoals({
        water_target_ml: Number(data.goals?.water_target_ml || 3000),
        calories_target: Number(data.goals?.calories_target || 2000),
        sleep_target_hours: Number(data.goals?.sleep_target_hours || 8),
        steps_target: Number(data.goals?.steps_target || 8000),
      });

      setWeekly(Array.isArray(data.weekly) ? data.weekly : []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWellness();
  }, [loadWellness]);

  const updateLog = (field: keyof WellnessLog, value: string) => {
    setLog((previous) => ({
      ...previous,
      [field]: field === "notes" ? value : Number(value),
    }));
  };

  const updateGoal = (field: keyof WellnessGoals, value: string) => {
    setGoals((previous) => ({
      ...previous,
      [field]: Number(value),
    }));
  };

  const saveLog = async () => {
    try {
      setSavingLog(true);
      setMessage("");
      setError("");

      const response = await apiFetch("/wellness/log", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          log_date: todayDate(),
          water_ml: log.water_ml,
          calories_consumed: log.calories_consumed,
          sleep_hours: log.sleep_hours,
          steps: log.steps,
          notes: log.notes || "",
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to save today's data.");
      }

      setMessage("Today's wellness data saved successfully!");
      await loadWellness();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save data.");
    } finally {
      setSavingLog(false);
    }
  };

  const saveGoals = async () => {
    try {
      setSavingGoals(true);
      setMessage("");
      setError("");

      const response = await apiFetch("/wellness/goals", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(goals),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to save goals.");
      }

      setMessage("Your daily goals have been updated!");
      await loadWellness();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save goals.");
    } finally {
      setSavingGoals(false);
    }
  };

  const stats = [
    {
      title: "Water Intake",
      value: `${log.water_ml.toLocaleString("en-IN")} ml`,
      target: `${goals.water_target_ml.toLocaleString("en-IN")} ml`,
      percent: progressPercent(log.water_ml, goals.water_target_ml),
      icon: Droplets,
      color: "text-sky-400",
      bg: "bg-sky-400/10",
      bar: "bg-sky-400",
    },
    {
      title: "Calories",
      value: `${log.calories_consumed.toLocaleString("en-IN")} kcal`,
      target: `${goals.calories_target.toLocaleString("en-IN")} kcal`,
      percent: progressPercent(
        log.calories_consumed,
        goals.calories_target
      ),
      icon: Flame,
      color: "text-orange-400",
      bg: "bg-orange-400/10",
      bar: "bg-orange-400",
    },
    {
      title: "Sleep",
      value: `${log.sleep_hours} hrs`,
      target: `${goals.sleep_target_hours} hrs`,
      percent: progressPercent(
        log.sleep_hours,
        goals.sleep_target_hours
      ),
      icon: Moon,
      color: "text-violet-400",
      bg: "bg-violet-400/10",
      bar: "bg-violet-400",
    },
    {
      title: "Steps",
      value: log.steps.toLocaleString("en-IN"),
      target: goals.steps_target.toLocaleString("en-IN"),
      percent: progressPercent(log.steps, goals.steps_target),
      icon: Footprints,
      color: "text-[#A3FF12]",
      bg: "bg-[#A3FF12]/10",
      bar: "bg-[#A3FF12]",
    },
  ];

  const chartData = weekly.map((item) => ({
    date: formatDate(item.log_date),
    steps: Number(item.steps),
    water: Number(item.water_ml),
  }));

  return (
    <main className="min-h-screen bg-[#090909] px-4 py-6 text-white sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-7">

        <section className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
          <div>
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-[#A3FF12]">
              <Activity size={17} />
              DAILY WELLNESS
            </div>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Wellness Tracker
            </h1>
            <p className="mt-2 text-sm text-gray-400">
              Build healthy habits. Track your daily wellness journey.
            </p>
            <p className="mt-3 text-sm text-gray-500">
              Today: {todayLabel || "Loading date..."}
            </p>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-[#A3FF12]/20 bg-[#141414] px-5 py-4">
            <div className="rounded-xl bg-[#A3FF12]/10 p-3 text-[#A3FF12]">
              <Target size={25} />
            </div>
            <div>
              <p className="text-xs text-gray-400">Daily goals completed</p>
              <p className="text-2xl font-bold">
                {stats.filter((item) => item.percent >= 100).length}/4
              </p>
            </div>
          </div>
        </section>

        {message && (
          <div className="flex items-center gap-2 rounded-xl border border-[#A3FF12]/30 bg-[#A3FF12]/10 p-4 text-sm text-[#A3FF12]">
            <CheckCircle2 size={18} />
            {message}
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400">
            {error}
          </div>
        )}

        {loading ? (
          <div className="rounded-2xl border border-[#292929] bg-[#141414] p-12 text-center text-gray-400">
            Loading your wellness data...
          </div>
        ) : (
          <>
            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {stats.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-2xl border border-[#292929] bg-[#141414] p-5 transition hover:border-[#A3FF12]/30"
                  >
                    <div className="flex items-center justify-between">
                      <div className={`rounded-xl p-3 ${item.bg} ${item.color}`}>
                        <Icon size={22} />
                      </div>
                      <span className="text-sm font-semibold text-gray-400">
                        {item.percent}%
                      </span>
                    </div>
                    <p className="mt-5 text-sm text-gray-400">{item.title}</p>
                    <p className="mt-1 text-2xl font-bold">{item.value}</p>
                    <div className="mt-4 h-2 overflow-hidden rounded-full bg-[#292929]">
                      <div
                        className={`h-full rounded-full transition-all ${item.bar}`}
                        style={{ width: `${item.percent}%` }}
                      />
                    </div>
                    <p className="mt-2 text-xs text-gray-500">
                      Target: {item.target}
                    </p>
                  </div>
                );
              })}
            </section>

            <section className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
              <div className="rounded-2xl border border-[#292929] bg-[#141414] p-5 sm:p-6">
                <div className="mb-6 flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-bold">Today's Activity</h2>
                    <p className="mt-1 text-sm text-gray-500">
                      Enter your daily wellness details
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#A3FF12]/10 p-3 text-[#A3FF12]">
                    <Activity size={22} />
                  </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm text-gray-300">
                      Water intake (ml)
                    </label>
                    <div className="relative">
                      <Droplets className="absolute left-3 top-3.5 text-sky-400" size={19} />
                      <input
                        type="number"
                        min="0"
                        max="20000"
                        value={log.water_ml}
                        onChange={(e) => updateLog("water_ml", e.target.value)}
                        className="w-full rounded-xl border border-[#333] bg-[#0D0D0D] py-3 pl-11 pr-4 text-white outline-none focus:border-[#A3FF12]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm text-gray-300">
                      Calories consumed (kcal)
                    </label>
                    <div className="relative">
                      <Flame className="absolute left-3 top-3.5 text-orange-400" size={19} />
                      <input
                        type="number"
                        min="0"
                        max="20000"
                        value={log.calories_consumed}
                        onChange={(e) => updateLog("calories_consumed", e.target.value)}
                        className="w-full rounded-xl border border-[#333] bg-[#0D0D0D] py-3 pl-11 pr-4 text-white outline-none focus:border-[#A3FF12]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm text-gray-300">
                      Sleep duration (hours)
                    </label>
                    <div className="relative">
                      <Moon className="absolute left-3 top-3.5 text-violet-400" size={19} />
                      <input
                        type="number"
                        min="0"
                        max="24"
                        step="0.5"
                        value={log.sleep_hours}
                        onChange={(e) => updateLog("sleep_hours", e.target.value)}
                        className="w-full rounded-xl border border-[#333] bg-[#0D0D0D] py-3 pl-11 pr-4 text-white outline-none focus:border-[#A3FF12]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm text-gray-300">
                      Daily steps
                    </label>
                    <div className="relative">
                      <Footprints className="absolute left-3 top-3.5 text-[#A3FF12]" size={19} />
                      <input
                        type="number"
                        min="0"
                        max="200000"
                        value={log.steps}
                        onChange={(e) => updateLog("steps", e.target.value)}
                        className="w-full rounded-xl border border-[#333] bg-[#0D0D0D] py-3 pl-11 pr-4 text-white outline-none focus:border-[#A3FF12]"
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-5">
                  <label className="mb-2 block text-sm text-gray-300">
                    Notes (optional)
                  </label>
                  <textarea
                    rows={3}
                    maxLength={500}
                    value={log.notes || ""}
                    onChange={(e) => updateLog("notes", e.target.value)}
                    placeholder="How was your day? Add a note..."
                    className="w-full resize-none rounded-xl border border-[#333] bg-[#0D0D0D] p-4 text-white outline-none placeholder:text-gray-600 focus:border-[#A3FF12]"
                  />
                </div>

                <button
                  onClick={saveLog}
                  disabled={savingLog}
                  className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#A3FF12] px-5 py-3.5 font-bold text-black transition hover:bg-[#b5ff45] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                >
                  <Save size={18} />
                  {savingLog ? "Saving..." : "Save Today's Activity"}
                </button>
              </div>

              <div className="rounded-2xl border border-[#292929] bg-[#141414] p-5 sm:p-6">
                <div className="mb-6 flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-bold">Daily Goals</h2>
                    <p className="mt-1 text-sm text-gray-500">
                      Customize your targets
                    </p>
                  </div>
                  <Target className="text-[#A3FF12]" size={23} />
                </div>

                <div className="space-y-5">
                  <div>
                    <label className="mb-2 block text-sm text-gray-300">
                      Water target (ml)
                    </label>
                    <input
                      type="number"
                      min="250"
                      max="10000"
                      value={goals.water_target_ml}
                      onChange={(e) => updateGoal("water_target_ml", e.target.value)}
                      className="w-full rounded-xl border border-[#333] bg-[#0D0D0D] p-3 text-white outline-none focus:border-[#A3FF12]"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm text-gray-300">
                      Calorie target (kcal)
                    </label>
                    <input
                      type="number"
                      min="500"
                      max="10000"
                      value={goals.calories_target}
                      onChange={(e) => updateGoal("calories_target", e.target.value)}
                      className="w-full rounded-xl border border-[#333] bg-[#0D0D0D] p-3 text-white outline-none focus:border-[#A3FF12]"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm text-gray-300">
                      Sleep target (hours)
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="24"
                      step="0.5"
                      value={goals.sleep_target_hours}
                      onChange={(e) => updateGoal("sleep_target_hours", e.target.value)}
                      className="w-full rounded-xl border border-[#333] bg-[#0D0D0D] p-3 text-white outline-none focus:border-[#A3FF12]"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm text-gray-300">
                      Steps target
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="100000"
                      value={goals.steps_target}
                      onChange={(e) => updateGoal("steps_target", e.target.value)}
                      className="w-full rounded-xl border border-[#333] bg-[#0D0D0D] p-3 text-white outline-none focus:border-[#A3FF12]"
                    />
                  </div>
                </div>

                <button
                  onClick={saveGoals}
                  disabled={savingGoals}
                  className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl border border-[#A3FF12]/40 bg-[#A3FF12]/10 px-5 py-3.5 font-semibold text-[#A3FF12] transition hover:bg-[#A3FF12]/20 disabled:opacity-50"
                >
                  <Target size={18} />
                  {savingGoals ? "Saving..." : "Save Daily Goals"}
                </button>
              </div>
            </section>

            <section className="rounded-2xl border border-[#292929] bg-[#141414] p-5 sm:p-6">
              <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-xl font-bold">Weekly Activity</h2>
                  <p className="mt-1 text-sm text-gray-500">
                    Your steps over the last 7 days
                  </p>
                </div>
                <div className="flex items-center gap-2 text-sm text-[#A3FF12]">
                  <TrendingUp size={17} />
                  Activity overview
                </div>
              </div>

              {chartData.length === 0 ? (
                <div className="flex min-h-[240px] flex-col items-center justify-center text-center">
                  <div className="rounded-full bg-[#A3FF12]/10 p-4 text-[#A3FF12]">
                    <Footprints size={30} />
                  </div>
                  <p className="mt-4 font-semibold">No weekly activity yet</p>
                  <p className="mt-1 text-sm text-gray-500">
                    Save your daily activity to see your chart here.
                  </p>
                </div>
              ) : (
                <div className="h-[280px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} margin={{ top: 10, right: 15, left: 0, bottom: 5 }}>
                      <CartesianGrid stroke="#292929" strokeDasharray="4 4" />
                      <XAxis dataKey="date" stroke="#777" tick={{ fill: "#999", fontSize: 12 }} />
                      <YAxis stroke="#777" tick={{ fill: "#999", fontSize: 12 }} />
                      <Tooltip
                        contentStyle={{
                          background: "#171717",
                          border: "1px solid #333",
                          borderRadius: "12px",
                          color: "#fff",
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="steps"
                        name="Steps"
                        stroke="#A3FF12"
                        strokeWidth={3}
                        dot={{ fill: "#A3FF12", r: 4 }}
                        activeDot={{ r: 7 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="water"
                        name="Water Intake (ml)"
                        stroke="#38BDF8"
                        strokeWidth={3}
                        dot={{ fill: "#38BDF8", r: 4 }}
                        activeDot={{ r: 7 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-[#292929] bg-[#141414] p-5 sm:p-6">
              <div className="mb-5 flex items-center gap-3">
                <div className="rounded-xl bg-[#A3FF12]/10 p-3 text-[#A3FF12]">
                  <CheckCircle2 size={22} />
                </div>
                <div>
                  <h2 className="text-xl font-bold">Daily Wellness Tips</h2>
                  <p className="text-sm text-gray-500">
                    Small habits make a big difference
                  </p>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { title: "Stay Hydrated", text: "Drink water regularly throughout the day.", icon: Droplets },
                  { title: "Eat Mindfully", text: "Keep track of your meals and portions.", icon: Flame },
                  { title: "Sleep Well", text: "Maintain a consistent sleep schedule.", icon: Moon },
                  { title: "Keep Moving", text: "Take regular walks and movement breaks.", icon: Footprints },
                ].map((tip) => {
                  const Icon = tip.icon;
                  return (
                    <div key={tip.title} className="rounded-xl border border-[#292929] bg-[#0D0D0D] p-4">
                      <Icon size={21} className="mb-3 text-[#A3FF12]" />
                      <h3 className="font-semibold">{tip.title}</h3>
                      <p className="mt-1 text-xs leading-5 text-gray-500">{tip.text}</p>
                    </div>
                  );
                })}
              </div>
            </section>
          </>
        )}

        <div className="flex items-center justify-center gap-2 pb-4 text-xs text-gray-600">
          <ArrowUpRight size={14} />
          FitLife AI · Powered by FitBytes.ai
        </div>
      </div>
    </main>
  );
}


