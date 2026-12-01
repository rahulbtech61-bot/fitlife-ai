"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarDays,
  TrendingDown,
  TrendingUp,
  Droplets,
  Flame,
  Footprints,
  Moon,
  Activity,
  FileText,
  RefreshCw,
} from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { apiFetch } from "@/lib/api";

type ReportData = {
  period: string;
  days: number;
  summary: {
    loggedDays: number;
    totalWater: number;
    totalCalories: number;
    totalSteps: number;
    averageSleep: number;
    averages: {
      water: number;
      calories: number;
      sleep: number;
      steps: number;
    };
    weightChange: number | null;
    startingWeight: number | null;
    currentWeight: number | null;
  };
  goals: {
    water_target_ml: number;
    calories_target: number;
    sleep_target_hours: number;
    steps_target: number;
  };
  wellness: Array<{
    log_date: string;
    water_ml: number;
    calories_consumed: number;
    sleep_hours: number;
    steps: number;
  }>;
  weightHistory: Array<{
    log_date: string;
    weight: number;
  }>;
};

export default function ReportsPage() {
  const [period, setPeriod] = useState<"week" | "month">("week");
  const [report, setReport] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadReport = async (selectedPeriod: "week" | "month") => {
    try {
      setLoading(true);
      setError("");

      const response = await apiFetch(`/reports?period=${selectedPeriod}`);
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load report.");
      }

      setReport(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReport(period);
  }, [period]);

  const formatDate = (value: string) =>
    new Date(value).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
    });

  const weightChange = report?.summary.weightChange ?? null;

  const stats = report
    ? [
        {
          title: "Average Water",
          value: `${report.summary.averages.water.toLocaleString("en-IN")} ml`,
          target: `${report.goals.water_target_ml.toLocaleString("en-IN")} ml daily target`,
          icon: Droplets,
        },
        {
          title: "Average Calories",
          value: `${report.summary.averages.calories.toLocaleString("en-IN")} kcal`,
          target: `${report.goals.calories_target.toLocaleString("en-IN")} kcal daily target`,
          icon: Flame,
        },
        {
          title: "Average Sleep",
          value: `${report.summary.averages.sleep} hrs`,
          target: `${report.goals.sleep_target_hours} hrs daily target`,
          icon: Moon,
        },
        {
          title: "Average Steps",
          value: report.summary.averages.steps.toLocaleString("en-IN"),
          target: `${report.goals.steps_target.toLocaleString("en-IN")} daily target`,
          icon: Footprints,
        },
      ]
    : [];

  return (
    <main className="min-h-screen bg-[#090909] text-white px-4 py-6 md:px-8">
      <div className="max-w-7xl mx-auto space-y-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-[#A3FF12] mb-4"
            >
              <ArrowLeft size={17} /> Back to Dashboard
            </Link>
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-2xl bg-[#A3FF12]/10 text-[#A3FF12]">
                <FileText size={25} />
              </div>
              <div>
                <h1 className="text-3xl font-bold">Weekly & Monthly Reports</h1>
                <p className="text-gray-400 text-sm mt-1">
                  Track your wellness performance and progress
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 bg-[#151515] border border-white/10 rounded-xl p-1">
            <button
              onClick={() => setPeriod("week")}
              className={`px-5 py-2 rounded-lg text-sm font-semibold ${
                period === "week"
                  ? "bg-[#A3FF12] text-black"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              Weekly
            </button>
            <button
              onClick={() => setPeriod("month")}
              className={`px-5 py-2 rounded-lg text-sm font-semibold ${
                period === "month"
                  ? "bg-[#A3FF12] text-black"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              Monthly
            </button>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center min-h-[350px] text-[#A3FF12] gap-3">
            <RefreshCw className="animate-spin" /> Loading your report...
          </div>
        ) : error ? (
          <div className="bg-red-500/10 border border-red-500/20 rounded-2xl p-6">
            <p className="text-red-400">{error}</p>
            <button
              onClick={() => loadReport(period)}
              className="mt-4 text-sm text-[#A3FF12]"
            >
              Try again
            </button>
          </div>
        ) : report ? (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {stats.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="bg-[#151515] border border-white/10 rounded-2xl p-5"
                  >
                    <div className="flex justify-between items-center">
                      <p className="text-gray-400 text-sm">{item.title}</p>
                      <Icon className="text-[#A3FF12]" size={21} />
                    </div>
                    <h2 className="text-2xl font-bold mt-4">{item.value}</h2>
                    <p className="text-xs text-gray-500 mt-2">{item.target}</p>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="lg:col-span-2 bg-[#151515] border border-white/10 rounded-2xl p-6">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h2 className="text-lg font-bold">Weight Progress</h2>
                    <p className="text-sm text-gray-500">
                      Your logged weight over {report.days} days
                    </p>
                  </div>
                  <Activity className="text-[#A3FF12]" />
                </div>

                {report.weightHistory.length > 0 ? (
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={report.weightHistory}>
                        <CartesianGrid stroke="#333" strokeDasharray="3 3" />
                        <XAxis
                          dataKey="log_date"
                          tickFormatter={formatDate}
                          stroke="#888"
                          fontSize={11}
                        />
                        <YAxis
                          stroke="#888"
                          fontSize={11}
                          domain={["auto", "auto"]}
                        />
                        <Tooltip
                          contentStyle={{
                            background: "#202020",
                            border: "1px solid #444",
                            borderRadius: 12,
                            color: "#fff",
                          }}
                          labelFormatter={(label) => formatDate(String(label))}
                        />
                        <Line
                          type="monotone"
                          dataKey="weight"
                          stroke="#A3FF12"
                          strokeWidth={3}
                          dot={{ fill: "#A3FF12", r: 5 }}
                          activeDot={{ r: 7 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="h-64 flex items-center justify-center text-gray-500 text-sm">
                    No weight records found for this period.
                  </div>
                )}
              </div>

              <div className="bg-[#151515] border border-white/10 rounded-2xl p-6">
                <h2 className="text-lg font-bold">Period Summary</h2>
                <p className="text-sm text-gray-500 mt-1">
                  Your overall activity
                </p>

                <div className="mt-7 space-y-6">
                  <div>
                    <p className="text-gray-500 text-sm">Days logged</p>
                    <p className="text-3xl font-bold text-[#A3FF12] mt-1">
                      {report.summary.loggedDays}
                      <span className="text-sm text-gray-500 font-normal">
                        {" "}/ {report.days} days
                      </span>
                    </p>
                  </div>

                  <div>
                    <p className="text-gray-500 text-sm">Total Water</p>
                    <p className="text-xl font-bold mt-1">
                      {(report.summary.totalWater / 1000).toFixed(1)} L
                    </p>
                  </div>

                  <div>
                    <p className="text-gray-500 text-sm">Total Steps</p>
                    <p className="text-xl font-bold mt-1">
                      {report.summary.totalSteps.toLocaleString("en-IN")}
                    </p>
                  </div>

                  <div>
                    <p className="text-gray-500 text-sm">Weight Change</p>
                    <div className="flex items-center gap-2 mt-1">
                      {weightChange !== null && weightChange < 0 ? (
                        <TrendingDown className="text-[#A3FF12]" />
                      ) : (
                        <TrendingUp className="text-gray-400" />
                      )}
                      <p className="text-xl font-bold">
                        {weightChange === null
                          ? "No data"
                          : `${weightChange > 0 ? "+" : ""}${weightChange} kg`}
                      </p>
                    </div>
                    {report.summary.startingWeight !== null && (
                      <p className="text-xs text-gray-500 mt-1">
                        {report.summary.startingWeight} kg →{" "}
                        {report.summary.currentWeight} kg
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-[#151515] border border-white/10 rounded-2xl p-6">
              <div className="flex items-center gap-2 mb-5">
                <CalendarDays className="text-[#A3FF12]" />
                <h2 className="text-lg font-bold">Daily Wellness History</h2>
              </div>

              {report.wellness.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm min-w-[650px]">
                    <thead>
                      <tr className="text-gray-500 border-b border-white/10">
                        <th className="text-left py-3">Date</th>
                        <th className="text-left py-3">Water</th>
                        <th className="text-left py-3">Calories</th>
                        <th className="text-left py-3">Sleep</th>
                        <th className="text-left py-3">Steps</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.wellness.map((day, index) => (
                        <tr
                          key={`${day.log_date}-${index}`}
                          className="border-b border-white/5"
                        >
                          <td className="py-4">{formatDate(day.log_date)}</td>
                          <td className="py-4">{day.water_ml.toLocaleString("en-IN")} ml</td>
                          <td className="py-4">{day.calories_consumed.toLocaleString("en-IN")} kcal</td>
                          <td className="py-4">{day.sleep_hours} hrs</td>
                          <td className="py-4">{day.steps.toLocaleString("en-IN")}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-gray-500 text-sm py-8 text-center">
                  No wellness entries found. Start logging your daily activity.
                </p>
              )}
            </div>
          </>
        ) : null}

        <p className="text-center text-xs text-gray-600 pb-4">
          FitLife AI · Powered by FitBytes.ai
        </p>
      </div>
    </main>
  );
}
