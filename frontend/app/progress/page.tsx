"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from "recharts";
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  Goal,
  Loader2,
  Plus,
  Scale,
  Target,
  Trash2,
  TrendingDown,
  TrendingUp,
  Weight,
  RefreshCw,
} from "lucide-react";
import { apiFetch } from "@/lib/api";

type WeightLog = {
  id: number;
  weight: number;
  log_date: string;
  notes?: string | null;
  created_at?: string;
};

type ProgressResponse = {
  success: boolean;
  logs: WeightLog[];
  targetWeight: number | null;
  profileWeight: number | null;
  height: number | null;
  message?: string;
};

const today = () => {
  const date = new Date();
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60000)
    .toISOString()
    .slice(0, 10);
};

const formatDate = (value: string) => {
  if (!value) return "—";
  const date = new Date(`${value.slice(0, 10)}T00:00:00`);
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatShortDate = (value: string) => {
  const date = new Date(`${value.slice(0, 10)}T00:00:00`);
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
  });
};

export default function ProgressPage() {
  const [logs, setLogs] = useState<WeightLog[]>([]);
  const [targetWeight, setTargetWeight] = useState("");
  const [savedTarget, setSavedTarget] = useState<number | null>(null);
  const [profileWeight, setProfileWeight] = useState<number | null>(null);
  const [height, setHeight] = useState<number | null>(null);

  const [weight, setWeight] = useState("");
  const [logDate, setLogDate] = useState("");
  const [notes, setNotes] = useState("");

  const [loading, setLoading] = useState(true);
  const [savingWeight, setSavingWeight] = useState(false);
  const [savingGoal, setSavingGoal] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadProgress = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await apiFetch("/progress");
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load progress");
      }

      const result = data as ProgressResponse;
      const sortedLogs = [...(result.logs || [])].sort(
        (a, b) =>
          new Date(a.log_date).getTime() -
          new Date(b.log_date).getTime()
      );

      setLogs(sortedLogs);
      setSavedTarget(result.targetWeight ?? null);
      setTargetWeight(
        result.targetWeight != null ? String(result.targetWeight) : ""
      );
      setProfileWeight(result.profileWeight ?? null);
      setHeight(result.height ?? null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setLogDate(today());
    loadProgress();
  }, [loadProgress]);

  const chartData = useMemo(
    () =>
      logs.map((log) => ({
        date: log.log_date,
        label: formatShortDate(log.log_date),
        weight: Number(log.weight),
      })),
    [logs]
  );

  const currentWeight = logs.length
    ? Number(logs[logs.length - 1].weight)
    : profileWeight;

  const startingWeight = logs.length
    ? Number(logs[0].weight)
    : profileWeight;

  const weightChange =
    currentWeight != null && startingWeight != null
      ? Number((currentWeight - startingWeight).toFixed(1))
      : null;

  const bmi =
    currentWeight != null && height != null && height > 0
      ? Number((currentWeight / Math.pow(height / 100, 2)).toFixed(1))
      : null;

  const remaining =
    currentWeight != null && savedTarget != null
      ? Number((currentWeight - savedTarget).toFixed(1))
      : null;

  const progressPercent =
    startingWeight != null &&
    savedTarget != null &&
    currentWeight != null &&
    startingWeight !== savedTarget
      ? Math.min(
          100,
          Math.max(
            0,
            ((startingWeight - currentWeight) /
              (startingWeight - savedTarget)) *
              100
          )
        )
      : 0;

  const handleAddWeight = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    const numericWeight = Number(weight);

    if (!Number.isFinite(numericWeight) || numericWeight < 25 || numericWeight > 350) {
      setError("Weight 25 se 350 kg ke beech hona chahiye.");
      return;
    }

    if (!logDate) {
      setError("Please select a date.");
      return;
    }

    setSavingWeight(true);

    try {
      const response = await apiFetch("/progress/weight", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          weight: numericWeight,
          logDate,
          notes,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to save weight");
      }

      setWeight("");
      setNotes("");
      setSuccess("Weight entry saved successfully!");
      await loadProgress();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save weight"
      );
    } finally {
      setSavingWeight(false);
    }
  };

  const handleSaveGoal = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    const numericTarget = Number(targetWeight);

    if (
      !Number.isFinite(numericTarget) ||
      numericTarget < 25 ||
      numericTarget > 350
    ) {
      setError("Target weight 25 se 350 kg ke beech hona chahiye.");
      return;
    }

    setSavingGoal(true);

    try {
      const response = await apiFetch("/progress/goal", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetWeight: numericTarget }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to update target");
      }

      setSavedTarget(numericTarget);
      setSuccess("Target weight updated successfully!");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update target"
      );
    } finally {
      setSavingGoal(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Are you sure you want to delete this entry?")) {
      return;
    }

    setError("");
    setSuccess("");
    setDeletingId(id);

    try {
      const response = await apiFetch(`/progress/weight/${id}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to delete entry");
      }

      setSuccess("Weight entry deleted.");
      await loadProgress();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to delete entry"
      );
    } finally {
      setDeletingId(null);
    }
  };

  const statCard =
    "rounded-2xl border border-[#292929] bg-[#141414] p-5 transition hover:border-[#A3FF12]/40";

  return (
    <main className="min-h-screen bg-[#090909] px-4 py-6 text-white sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-7">

        {/* Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <Link
              href="/"
              className="mb-4 inline-flex items-center gap-2 text-sm text-gray-400 transition hover:text-[#A3FF12]"
            >
              ← Back to Dashboard
            </Link>

            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-[#A3FF12]/10 p-3">
                <Activity className="h-7 w-7 text-[#A3FF12]" />
              </div>
              <div>
                <h1 className="text-2xl font-bold sm:text-3xl">
                  Progress Tracker
                </h1>
                <p className="mt-1 text-sm text-gray-400">
                  Track your weight, monitor your journey and reach your goal.
                </p>
              </div>
            </div>
          </div>

          <button
            onClick={loadProgress}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#333] px-4 py-3 text-sm font-semibold text-gray-300 transition hover:border-[#A3FF12] hover:text-[#A3FF12] disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Refresh Data
          </button>
        </div>

        {/* Messages */}
        {error && (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {error}
          </div>
        )}

        {success && (
          <div className="flex items-center gap-2 rounded-xl border border-[#A3FF12]/30 bg-[#A3FF12]/10 px-4 py-3 text-sm text-[#A3FF12]">
            <CheckCircle2 className="h-4 w-4" />
            {success}
          </div>
        )}

        {loading ? (
          <div className="flex min-h-[350px] items-center justify-center">
            <div className="text-center">
              <Loader2 className="mx-auto h-9 w-9 animate-spin text-[#A3FF12]" />
              <p className="mt-3 text-sm text-gray-400">
                Loading your progress...
              </p>
            </div>
          </div>
        ) : (
          <>
            {/* Stats */}
            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div className={statCard}>
                <div className="flex items-center justify-between">
                  <p className="text-sm text-gray-400">Current Weight</p>
                  <Scale className="h-5 w-5 text-[#A3FF12]" />
                </div>
                <p className="mt-4 text-3xl font-bold">
                  {currentWeight != null ? `${currentWeight} kg` : "—"}
                </p>
                <p className="mt-2 text-xs text-gray-500">
                  Latest recorded weight
                </p>
              </div>

              <div className={statCard}>
                <div className="flex items-center justify-between">
                  <p className="text-sm text-gray-400">Starting Weight</p>
                  <Weight className="h-5 w-5 text-[#A3FF12]" />
                </div>
                <p className="mt-4 text-3xl font-bold">
                  {startingWeight != null ? `${startingWeight} kg` : "—"}
                </p>
                <p className="mt-2 text-xs text-gray-500">
                  First recorded weight
                </p>
              </div>

              <div className={statCard}>
                <div className="flex items-center justify-between">
                  <p className="text-sm text-gray-400">Total Change</p>
                  {weightChange != null && weightChange <= 0 ? (
                    <TrendingDown className="h-5 w-5 text-[#A3FF12]" />
                  ) : (
                    <TrendingUp className="h-5 w-5 text-orange-400" />
                  )}
                </div>
                <p className="mt-4 text-3xl font-bold">
                  {weightChange != null
                    ? `${weightChange > 0 ? "+" : ""}${weightChange} kg`
                    : "—"}
                </p>
                <p className="mt-2 text-xs text-gray-500">
                  Change since first entry
                </p>
              </div>

              <div className={statCard}>
                <div className="flex items-center justify-between">
                  <p className="text-sm text-gray-400">Current BMI</p>
                  <Activity className="h-5 w-5 text-[#A3FF12]" />
                </div>
                <p className="mt-4 text-3xl font-bold">
                  {bmi != null ? bmi : "—"}
                </p>
                <p className="mt-2 text-xs text-gray-500">
                  Based on latest weight and profile height
                </p>
              </div>
            </section>

            {/* Chart and Goal */}
            <section className="grid grid-cols-1 gap-5 xl:grid-cols-3">
              <div className="rounded-2xl border border-[#292929] bg-[#141414] p-5 sm:p-6 xl:col-span-2">
                <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold">Weight History</h2>
                    <p className="mt-1 text-sm text-gray-500">
                      Visual overview of your weight journey
                    </p>
                  </div>
                  <span className="rounded-full border border-[#A3FF12]/20 bg-[#A3FF12]/10 px-3 py-1 text-xs font-semibold text-[#A3FF12]">
                    {logs.length} Entries
                  </span>
                </div>

                {chartData.length >= 1 ? (
                  <div className="h-[300px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart
                        data={chartData}
                        margin={{ top: 10, right: 12, left: -15, bottom: 5 }}
                      >
                        <CartesianGrid
                          stroke="#292929"
                          strokeDasharray="4 4"
                          vertical={false}
                        />
                        <XAxis
                          dataKey="label"
                          stroke="#777"
                          tick={{ fill: "#999", fontSize: 11 }}
                          tickLine={false}
                          axisLine={false}
                        />
                        <YAxis
                          domain={["auto", "auto"]}
                          stroke="#777"
                          tick={{ fill: "#999", fontSize: 11 }}
                          tickLine={false}
                          axisLine={false}
                          width={48}
                          tickFormatter={(value) => `${value} kg`}
                        />
                        <Tooltip
                          contentStyle={{
                            background: "#090909",
                            border: "1px solid #333",
                            borderRadius: "12px",
                            color: "#fff",
                          }}
                          labelStyle={{ color: "#A3FF12" }}
                          formatter={(value) => [`${value} kg`, "Weight"]}
                        />
                        {savedTarget != null && (
                          <ReferenceLine
                            y={savedTarget}
                            stroke="#A3FF12"
                            strokeDasharray="5 5"
                            label={{
                              value: "Target",
                              fill: "#A3FF12",
                              fontSize: 11,
                            }}
                          />
                        )}
                        <Line
                          type="monotone"
                          dataKey="weight"
                          stroke="#A3FF12"
                          strokeWidth={3}
                          dot={{
                            r: 5,
                            fill: "#A3FF12",
                            stroke: "#090909",
                            strokeWidth: 2,
                          }}
                          activeDot={{ r: 7, fill: "#fff" }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="flex h-[300px] flex-col items-center justify-center rounded-xl border border-dashed border-[#333] text-center">
                    <Activity className="h-10 w-10 text-gray-600" />
                    <p className="mt-3 font-semibold text-gray-300">
                      No weight history yet
                    </p>
                    <p className="mt-1 text-sm text-gray-500">
                      Add your first weight entry to see your graph.
                    </p>
                  </div>
                )}
              </div>

              {/* Goal Card */}
              <div className="rounded-2xl border border-[#292929] bg-[#141414] p-5 sm:p-6">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-[#A3FF12]/10 p-3">
                    <Goal className="h-6 w-6 text-[#A3FF12]" />
                  </div>
                  <div>
                    <h2 className="font-bold">Your Goal</h2>
                    <p className="text-xs text-gray-500">
                      Set your target weight
                    </p>
                  </div>
                </div>

                <div className="my-7 text-center">
                  <p className="text-sm text-gray-400">Target Weight</p>
                  <p className="mt-2 text-4xl font-bold text-[#A3FF12]">
                    {savedTarget != null ? `${savedTarget} kg` : "—"}
                  </p>
                  {remaining != null && (
                    <p className="mt-2 text-sm text-gray-400">
                      {remaining > 0
                        ? `${remaining} kg remaining`
                        : remaining < 0
                          ? `${Math.abs(remaining)} kg below target`
                          : "Target reached!"}
                    </p>
                  )}
                </div>

                <form onSubmit={handleSaveGoal} className="space-y-3">
                  <label className="block text-sm font-medium text-gray-300">
                    Set target weight (kg)
                  </label>
                  <input
                    type="number"
                    min="25"
                    max="350"
                    step="0.1"
                    value={targetWeight}
                    onChange={(e) => setTargetWeight(e.target.value)}
                    placeholder="e.g. 75"
                    required
                    className="w-full rounded-xl border border-[#333] bg-[#090909] px-4 py-3 text-white outline-none transition focus:border-[#A3FF12]"
                  />
                  <button
                    type="submit"
                    disabled={savingGoal}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#A3FF12] px-4 py-3 font-bold text-black transition hover:bg-[#b7ff45] disabled:opacity-60"
                  >
                    {savingGoal ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Target className="h-4 w-4" />
                    )}
                    Save Target
                  </button>
                </form>

                {savedTarget != null && currentWeight != null && (
                  <div className="mt-6">
                    <div className="mb-2 flex justify-between text-xs text-gray-400">
                      <span>Goal progress</span>
                      <span>{Math.round(progressPercent)}%</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-[#292929]">
                      <div
                        className="h-full rounded-full bg-[#A3FF12] transition-all"
                        style={{ width: `${progressPercent}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* Add Weight + BMI */}
            <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <div className="rounded-2xl border border-[#292929] bg-[#141414] p-5 sm:p-6">
                <div className="mb-5 flex items-center gap-3">
                  <div className="rounded-xl bg-[#A3FF12]/10 p-3">
                    <Plus className="h-6 w-6 text-[#A3FF12]" />
                  </div>
                  <div>
                    <h2 className="font-bold">Add Weight Entry</h2>
                    <p className="text-xs text-gray-500">
                      Record your latest weight
                    </p>
                  </div>
                </div>

                <form onSubmit={handleAddWeight} className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-2 block text-sm text-gray-300">
                        Weight (kg)
                      </label>
                      <input
                        type="number"
                        min="25"
                        max="350"
                        step="0.1"
                        value={weight}
                        onChange={(e) => setWeight(e.target.value)}
                        placeholder="e.g. 102.5"
                        required
                        className="w-full rounded-xl border border-[#333] bg-[#090909] px-4 py-3 text-white outline-none focus:border-[#A3FF12]"
                      />
                    </div>
                    <div>
                      <label className="mb-2 block text-sm text-gray-300">
                        Date
                      </label>
                      <input
                        type="date"
                        value={logDate}
                        max={today()}
                        onChange={(e) => setLogDate(e.target.value)}
                        required
                        className="w-full rounded-xl border border-[#333] bg-[#090909] px-4 py-3 text-white outline-none focus:border-[#A3FF12]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm text-gray-300">
                      Notes (optional)
                    </label>
                    <textarea
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      maxLength={500}
                      rows={3}
                      placeholder="Add a short note about your progress..."
                      className="w-full resize-none rounded-xl border border-[#333] bg-[#090909] px-4 py-3 text-white outline-none focus:border-[#A3FF12]"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={savingWeight}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#A3FF12] px-4 py-3 font-bold text-black transition hover:bg-[#b7ff45] disabled:opacity-60"
                  >
                    {savingWeight ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Plus className="h-4 w-4" />
                    )}
                    Save Weight Entry
                  </button>
                </form>
              </div>

              <div className="rounded-2xl border border-[#292929] bg-[#141414] p-5 sm:p-6">
                <div className="mb-5 flex items-center gap-3">
                  <div className="rounded-xl bg-[#A3FF12]/10 p-3">
                    <Activity className="h-6 w-6 text-[#A3FF12]" />
                  </div>
                  <div>
                    <h2 className="font-bold">Body Metrics</h2>
                    <p className="text-xs text-gray-500">
                      Calculated from your profile
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between rounded-xl border border-[#292929] bg-[#090909] p-4">
                    <div>
                      <p className="text-sm text-gray-400">Height</p>
                      <p className="mt-1 text-xl font-bold">
                        {height != null ? `${height} cm` : "Not available"}
                      </p>
                    </div>
                    <Scale className="h-6 w-6 text-[#A3FF12]" />
                  </div>

                  <div className="flex items-center justify-between rounded-xl border border-[#292929] bg-[#090909] p-4">
                    <div>
                      <p className="text-sm text-gray-400">Latest BMI</p>
                      <p className="mt-1 text-xl font-bold">
                        {bmi != null ? bmi : "Not available"}
                      </p>
                    </div>
                    <Activity className="h-6 w-6 text-[#A3FF12]" />
                  </div>

                  <p className="rounded-xl border border-[#333] bg-[#090909] p-4 text-xs leading-5 text-gray-500">
                    BMI is a general screening measure, not a diagnosis. It
                    does not account for muscle mass or individual health
                    differences.
                  </p>
                </div>
              </div>
            </section>

            {/* Weight History Table */}
            <section className="overflow-hidden rounded-2xl border border-[#292929] bg-[#141414]">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#292929] p-5 sm:px-6">
                <div>
                  <h2 className="font-bold">Weight History</h2>
                  <p className="mt-1 text-xs text-gray-500">
                    All your saved weight entries
                  </p>
                </div>
                <span className="rounded-lg bg-[#090909] px-3 py-2 text-xs text-gray-400">
                  {logs.length} records
                </span>
              </div>

              {logs.length === 0 ? (
                <div className="p-10 text-center">
                  <CalendarDays className="mx-auto h-9 w-9 text-gray-600" />
                  <p className="mt-3 font-semibold text-gray-300">
                    No records found
                  </p>
                  <p className="mt-1 text-sm text-gray-500">
                    Your saved entries will appear here.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[600px] text-left text-sm">
                    <thead className="bg-[#090909] text-xs uppercase text-gray-500">
                      <tr>
                        <th className="px-6 py-4 font-medium">Date</th>
                        <th className="px-6 py-4 font-medium">Weight</th>
                        <th className="px-6 py-4 font-medium">Notes</th>
                        <th className="px-6 py-4 text-right font-medium">
                          Action
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {[...logs].reverse().map((log) => (
                        <tr
                          key={log.id}
                          className="border-t border-[#292929] transition hover:bg-white/[0.02]"
                        >
                          <td className="px-6 py-4 text-gray-300">
                            <span className="inline-flex items-center gap-2">
                              <Clock className="h-4 w-4 text-gray-500" />
                              {formatDate(log.log_date)}
                            </span>
                          </td>
                          <td className="px-6 py-4 font-bold text-[#A3FF12]">
                            {Number(log.weight).toFixed(1)} kg
                          </td>
                          <td className="max-w-[240px] truncate px-6 py-4 text-gray-400">
                            {log.notes || "—"}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <button
                              onClick={() => handleDelete(log.id)}
                              disabled={deletingId === log.id}
                              title="Delete entry"
                              className="rounded-lg p-2 text-gray-500 transition hover:bg-red-500/10 hover:text-red-400 disabled:opacity-40"
                            >
                              {deletingId === log.id ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <Trash2 className="h-4 w-4" />
                              )}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* Footer */}
            <div className="flex flex-col items-center justify-between gap-2 border-t border-[#292929] pt-5 text-center text-xs text-gray-600 sm:flex-row">
              <p>FitLife AI · Powered by FitBytes.ai</p>
              <p>Small steps. Consistent progress.</p>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
