
"use client";

import { useEffect, useMemo, useState } from "react";
import DownloadWellnessPDF from "./components/DownloadWellnessPDF";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Droplets,
  Dumbbell,
  Flame,
  Heart,
  HeartPulse,
  LayoutDashboard,
  Leaf,
  LogOut,
  Menu,
  Scissors,
  Search,
  ShieldCheck,
  Sparkles,
  Target,
  Utensils,
  UserRound,
  X,
  Scale,
  ChartNoAxesCombined,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

const API = "http://localhost:5000/api";

const navigation = [
  { name: "Overview", icon: LayoutDashboard, href: "/" },
  { name: "My Profile", icon: UserRound, href: "/profile" },
  { name: "Body Analysis", icon: Activity, href: "/body-analysis" },
  { name: "Diet Planner", icon: Utensils, href: "/diet" },
  { name: "Gym & Exercise", icon: Dumbbell, href: "/gym" },
  { name: "Skin Care", icon: Sparkles, href: "/skin-care" },
  { name: "Hair Care", icon: Scissors, href: "/hair-care" },
  { name: "Wellness Tracker", icon: HeartPulse, href: "/wellness" },
  { name: "Progress Tracker", icon: ChartNoAxesCombined, href: "/progress" },
  { name: "Weekly & Monthly Reports", icon: Activity, href: "/reports" },
];

const wellnessTools = [
  {
    name: "Body Analysis",
    description: "Understand your BMI, calories and body metrics.",
    href: "/body-analysis",
    icon: Activity,
    bg: "bg-[#17232b]",
    color: "text-sky-400",
    tag: "BODY HEALTH",
  },
  {
    name: "Diet Planner",
    description: "Explore meals, nutrition and daily calorie targets.",
    href: "/diet",
    icon: Utensils,
    bg: "bg-[#292016]",
    color: "text-orange-400",
    tag: "NUTRITION",
  },
  {
    name: "Gym & Exercise",
    description: "Explore muscle groups and track your workouts.",
    href: "/gym",
    icon: Dumbbell,
    bg: "bg-[#211a30]",
    color: "text-violet-400",
    tag: "FITNESS",
  },
  {
    name: "Skin Care",
    description: "Discover skincare ingredients and daily routines.",
    href: "/skin-care",
    icon: Sparkles,
    bg: "bg-[#2b1924]",
    color: "text-pink-400",
    tag: "SKIN WELLNESS",
  },
  {
    name: "Progress Tracker",
    description: "Track your weight history, monitor progress and reach your target.",
    href: "/progress",
    icon: ChartNoAxesCombined,
    bg: "bg-[#202817]",
    color: "text-[#A3FF12]",
    tag: "PROGRESS",
  },
  {
    name: "Weekly & Monthly Reports",
    description: "Review your weekly and monthly wellness performance, calories, sleep and weight trends.",
    href: "/reports",
    icon: Activity,
    bg: "bg-[#202817]",
    color: "text-[#A3FF12]",
    tag: "WELLNESS REPORTS",
  },
  {
    name: "Hair Care",
    description: "Explore hair nutrition, products and routines.",
    href: "/hair-care",
    icon: Scissors,
    bg: "bg-[#2b2417]",
    color: "text-amber-400",
    tag: "HAIR WELLNESS",
  },
];

type DataRecord = Record<string, unknown>;

type WorkoutLog = {
  id: number;
  workout_date: string;
  exercise_name: string;
  sets: number;
  reps: number;
  duration_minutes: number;
};

type DashboardData = {
  profile: DataRecord | null;
  analysis: DataRecord | null;
  workouts: WorkoutLog[];
  dietPlan: DataRecord | null;
};

function asRecord(value: unknown): DataRecord | null {
  if (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  ) {
    return value as DataRecord;
  }

  return null;
}

function getNestedRecord(
  source: DataRecord | null,
  keys: string[]
): DataRecord | null {
  if (!source) return null;

  for (const key of keys) {
    const result = asRecord(source[key]);
    if (result) return result;
  }

  return source;
}

function getNumber(
  source: DataRecord | null,
  keys: string[]
): number | null {
  if (!source) return null;

  for (const key of keys) {
    const value = source[key];

    if (
      typeof value === "number" &&
      Number.isFinite(value)
    ) {
      return value;
    }

    if (typeof value === "string" && value.trim()) {
      const parsed = Number(value);

      if (Number.isFinite(parsed)) return parsed;
    }
  }

  return null;
}

function getText(
  source: DataRecord | null,
  keys: string[],
  fallback = ""
): string {
  if (!source) return fallback;

  for (const key of keys) {
    const value = source[key];

    if (typeof value === "string" && value.trim()) {
      return value;
    }
  }

  return fallback;
}

async function fetchApi(endpoint: string): Promise<unknown> {
  const token = localStorage.getItem("fitlife-token");

  if (!token) {
    window.location.assign("/login");
    throw new Error("Please login to continue.");
  }

  const response = await fetch(`${API}${endpoint}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const text = await response.text();

  let data: unknown;

  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(`Invalid API response from ${endpoint}`);
  }

  if (response.status === 401) {
    localStorage.removeItem("fitlife-token");
    localStorage.removeItem("fitlife-user");
    window.location.assign("/login");
    throw new Error("Your session has expired. Please login again.");
  }

  if (!response.ok) {
    const errorData = asRecord(data);

    throw new Error(
      getText(errorData, ["message"], `API error: ${endpoint}`)
    );
  }

  return data;
}

// This function is called only inside useEffect.
function getToday() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getDateString(value: string) {
  return String(value).slice(0, 10);
}

function parseGoals(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.filter(
      (item): item is string => typeof item === "string"
    );
  }

  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);

      return Array.isArray(parsed)
        ? parsed.filter(
            (item): item is string => typeof item === "string"
          )
        : [];
    } catch {
      return [];
    }
  }

  return [];
}

export default function Home() {
  const pathname = usePathname();
  const router = useRouter();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [search, setSearch] = useState("");

  const [today, setToday] = useState("");
  const [currentDate, setCurrentDate] = useState("");

  const [dashboard, setDashboard] = useState<DashboardData>({
    profile: null,
    analysis: null,
    workouts: [],
    dietPlan: null,
  });

  const [isLoading, setIsLoading] = useState(true);
  const [loadMessage, setLoadMessage] = useState("");

  const activePage =
    navigation.find((item) => item.href === pathname)?.name ||
    "Overview";

  // Verify the login session before loading private dashboard data.
  useEffect(() => {
    let mounted = true;

    const token = localStorage.getItem("fitlife-token");

    if (!token) {
      router.replace("/login");
      return () => {
        mounted = false;
      };
    }

    const now = new Date();

    setToday(getToday());

    setCurrentDate(
      now.toLocaleDateString("en-IN", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    );

    async function loadDashboard() {
      try {
        const authResponse = await fetch(`${API}/auth/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!authResponse.ok) {
          localStorage.removeItem("fitlife-token");
          localStorage.removeItem("fitlife-user");
          router.replace("/login");
          return;
        }
      } catch {
        if (mounted) {
          setLoadMessage("Unable to verify your login. Please check the backend server.");
          setIsLoading(false);
        }
        return;
      }

      const results = await Promise.allSettled([
        fetchApi("/profiles"),
        fetchApi("/body-analysis"),
        fetchApi("/workouts"),
        fetchApi("/diet"),
      ]);

      if (!mounted) return;

      const profileResponse =
        results[0].status === "fulfilled"
          ? asRecord(results[0].value)
          : null;

      const analysisResponse =
        results[1].status === "fulfilled"
          ? asRecord(results[1].value)
          : null;

      const workoutResponse =
        results[2].status === "fulfilled"
          ? asRecord(results[2].value)
          : null;

      const dietResponse =
        results[3].status === "fulfilled"
          ? asRecord(results[3].value)
          : null;

      const profile = getNestedRecord(
        profileResponse,
        ["profile", "data", "user"]
      );

      const analysis = getNestedRecord(
        analysisResponse,
        ["analysis", "bodyAnalysis", "data"]
      );

      const workoutData =
        workoutResponse &&
        Array.isArray(workoutResponse.workouts)
          ? workoutResponse.workouts
          : [];

      const dietPlan = asRecord(dietResponse?.plan);

      setDashboard({
        profile,
        analysis,
        workouts: workoutData as WorkoutLog[],
        dietPlan,
      });

      const failed = results.some(
        (result) => result.status === "rejected"
      );

      if (failed) {
        setLoadMessage(
          "Some dashboard information could not be loaded. Check your backend server."
        );
      }

      setIsLoading(false);
    }

    loadDashboard();

    return () => {
      mounted = false;
    };
  }, [router]);

  const profile = dashboard.profile;
  const analysis = dashboard.analysis;

  const name = getText(
    profile,
    ["name", "full_name", "username"],
    "Welcome"
  );

  const initials = name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const weight = getNumber(profile, [
    "weight",
    "current_weight",
  ]);

  const bmi = getNumber(analysis, ["bmi", "BMI"]);

  const calories = getNumber(analysis, [
    "dailyCalories",
    "daily_calories",
    "targetCalories",
    "target_calories",
  ]);

  const water = getNumber(analysis, [
    "water",
    "waterIntake",
    "water_intake",
    "waterLitres",
    "water_litres",
  ]);

  const protein = getNumber(analysis, [
    "protein",
    "proteinGrams",
    "protein_grams",
  ]);

  const carbs = getNumber(analysis, [
    "carbs",
    "carbohydrates",
  ]);

  const fat = getNumber(analysis, [
    "fat",
    "fats",
  ]);

  // Use state initialized after mount, not new Date() during render.
  const todayWorkouts = dashboard.workouts.filter(
    (log) =>
      today &&
      getDateString(log.workout_date) === today
  );

  const recentWorkouts = [...dashboard.workouts]
    .sort((a, b) =>
      getDateString(b.workout_date).localeCompare(
        getDateString(a.workout_date)
      )
    )
    .slice(0, 5);

  const waterLabel =
    water === null
      ? "--"
      : water >= 20
      ? `${Math.round(water)} ml`
      : `${water.toFixed(1)} L`;

  const goals = parseGoals(profile?.goals);

  const filteredTools = useMemo(
    () =>
      wellnessTools.filter((tool) =>
        `${tool.name} ${tool.description} ${tool.tag}`
          .toLowerCase()
          .includes(search.toLowerCase())
      ),
    [search]
  );

  function handleLogout() {
    localStorage.removeItem("fitlife-token");
    localStorage.removeItem("fitlife-user");
    router.replace("/login");
  }

  return (
    <div className="min-h-screen bg-[#090909] text-zinc-100">

      {/* Mobile overlay */}
      {sidebarOpen && (
        <button
          aria-label="Close sidebar"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[260px] flex-col border-r border-[#292929] bg-[#141414] px-5 py-6 transition-transform duration-300 lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="mb-10 flex items-center justify-between px-2">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#A3FF12] text-white">
              <HeartPulse size={23} />
            </div>

            <div>
              <h1 className="text-xl font-bold tracking-tight text-white">
                FitLife <span className="text-[#A3FF12]">AI</span>
              </h1>
              <p className="text-[11px] font-medium tracking-wide text-zinc-500">
                POWERED BY FITBYTES.AI
              </p>
            </div>
          </div>

          <button
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-2 text-zinc-500 hover:bg-[#222222] lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

        <p className="mb-3 px-3 text-[11px] font-bold uppercase tracking-[0.15em] text-zinc-500">
          Workspace
        </p>

        <nav className="space-y-1">
          {navigation.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;

            return (
              <Link
                key={item.name}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium transition ${
                  active
                    ? "bg-[#A3FF12]/10 text-[#A3FF12]"
                    : "text-zinc-400 hover:bg-[#1c1c1c] hover:text-white"
                }`}
              >
                <Icon size={19} />
                {item.name}

                {active && (
                  <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#A3FF12]" />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto rounded-2xl bg-[#171d13] p-4">
          <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-[#141414] text-[#A3FF12]">
            <Sparkles size={19} />
          </div>

          <h3 className="text-sm font-semibold text-zinc-100">
            Small steps, big results
          </h3>

          <p className="mt-1 text-xs leading-5 text-zinc-400">
            Consistency is the key to building a healthier lifestyle.
          </p>
        </div>

        <Link
          href="/profile"
          onClick={() => setSidebarOpen(false)}
          className="mt-5 flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-zinc-400 transition hover:bg-[#1c1c1c]"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#A3FF12]/15 text-sm font-bold text-[#A3FF12]">
            {initials || "U"}
          </div>
          <span className="flex-1 text-left">My Profile</span>
          <ChevronRight size={16} />
        </Link>

        <button
          onClick={handleLogout}
          className="mt-2 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-red-400 transition hover:bg-red-950/40"
        >
          <LogOut size={18} />
          Logout
        </button>
      </aside>

      {/* Main content */}
      <main className="min-h-screen lg:ml-[260px]">

        {/* Header */}
        <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-[#292929] bg-[#090909]/95 px-5 backdrop-blur-md sm:px-8 lg:px-10">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-xl p-2 text-zinc-300 hover:bg-[#222222] lg:hidden"
              aria-label="Open menu"
            >
              <Menu size={22} />
            </button>

            <div>
              <p className="text-xs font-medium text-zinc-500">
                POWERED BY FITBYTES.AI
              </p>
              <h2 className="text-lg font-bold text-white">
                {activePage}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-5">
            <div className="hidden items-center gap-2 rounded-xl bg-[#1c1c1c] px-3 py-2 md:flex">
              <Search size={17} className="text-zinc-500" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search wellness tools..."
                className="w-44 bg-transparent text-sm text-zinc-200 outline-none placeholder:text-zinc-500"
              />
            </div>

            <DownloadWellnessPDF />

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-2 rounded-xl bg-red-950/40 px-4 py-3 text-sm font-semibold text-red-400 transition hover:bg-red-950/60"
            >
              <LogOut size={17} />
              <span className="hidden sm:inline">Logout</span>
            </button>

            <Link
              href="/profile"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[#A3FF12]/15 text-sm font-bold text-[#A3FF12]"
              aria-label="Open profile"
            >
              {initials || "U"}
            </Link>
          </div>
        </header>

        <div className="mx-auto max-w-[1500px] px-5 py-8 sm:px-8 lg:px-10">

          {/* Welcome */}
          <section className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div>
              <p className="mb-2 text-sm font-medium text-[#A3FF12]">
                YOUR WELLNESS JOURNEY STARTS HERE
              </p>

              <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Welcome back, {name.split(" ")[0]}!
              </h1>

              <p className="mt-2 text-sm text-zinc-400">
                {currentDate || "Your personal wellness space"} Â· A little progress every day adds up.
              </p>
            </div>

            <Link
              href="/diet"
              className="flex w-fit items-center gap-2 rounded-xl bg-[#A3FF12] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-700/15 transition hover:bg-[#8de000]"
            >
              <CalendarDays size={17} />
              View my plan
            </Link>
          </section>

          {loadMessage && (
            <div className="mb-5 rounded-xl border border-amber-900 bg-[#2b2417] p-3 text-sm text-amber-300">
              {loadMessage}
            </div>
          )}
           
          {/* Stats */}
          <section className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Current Weight"
              value={
                isLoading
                  ? "..."
                  : weight !== null
                  ? weight.toFixed(1)
                  : "--"
              }
              unit="kg"
              note="Latest saved profile"
              icon={Scale}
              iconColor="bg-[#292016] text-orange-400"
            />

            <StatCard
              title="BMI"
              value={
                isLoading
                  ? "..."
                  : bmi !== null
                  ? bmi.toFixed(1)
                  : "--"
              }
              unit="BMI"
              note="From your body analysis"
              icon={Activity}
              iconColor="bg-[#17232b] text-sky-400"
            />

            <StatCard
              title="Daily Calories"
              value={
                isLoading
                  ? "..."
                  : calories !== null
                  ? Math.round(calories).toLocaleString("en-IN")
                  : "--"
              }
              unit="kcal"
              note="Calculated daily target"
              icon={Flame}
              iconColor="bg-[#292016] text-orange-400"
            />

            <StatCard
              title="Today's Workouts"
              value={isLoading ? "..." : String(todayWorkouts.length)}
              unit="sessions"
              note="Saved workout records today"
              icon={Dumbbell}
              iconColor="bg-[#211a30] text-violet-400"
            />
          </section>

          {/* Hero and targets */}
          <section className="mb-8 grid gap-5 xl:grid-cols-[1.5fr_1fr]">
            <div className="relative overflow-hidden rounded-3xl bg-[#A3FF12] p-7 text-white sm:p-9">
              <div className="relative z-10 max-w-[490px]">
                <span className="inline-flex items-center gap-2 rounded-full bg-[#141414]/10 px-3 py-1.5 text-xs font-medium text-black">
                  <Sparkles size={14} />
                  YOUR PERSONAL WELLNESS PLAN
                </span>

                <h2 className="mt-5 text-2xl font-bold leading-tight sm:text-3xl">
                  Build a healthier life, one day at a time.
                </h2>

                <p className="mt-3 max-w-md text-sm leading-6 text-black/70">
                  Explore your body insights, nutrition, workouts and personal care routines in one place.
                </p>

                <Link
                  href="/profile"
                  className="mt-6 inline-flex items-center rounded-xl bg-[#141414] px-5 py-3 text-sm font-semibold text-[#A3FF12] transition hover:bg-[#A3FF12]/10"
                >
                  Update your profile
                  <ArrowUpRight className="ml-2" size={16} />
                </Link>
              </div>

              <div className="pointer-events-none absolute -right-12 -top-16 h-72 w-72 rounded-full border-[35px] border-white/5" />
              <div className="pointer-events-none absolute -bottom-32 right-20 h-72 w-72 rounded-full border-[35px] border-white/5" />

              <div className="pointer-events-none absolute right-10 top-12 hidden h-28 w-28 rotate-12 items-center justify-center rounded-[35px] bg-[#141414]/10 text-black/70 sm:flex">
                <HeartPulse size={65} strokeWidth={1.2} />
              </div>
            </div>

            <div className="rounded-3xl border border-[#292929] bg-[#141414] p-6 shadow-sm sm:p-7">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-white">
                    Daily wellness targets
                  </h3>
                  <p className="mt-1 text-xs text-zinc-500">
                    Calculated from your profile
                  </p>
                </div>

                <span className="rounded-lg bg-[#A3FF12]/10 p-2 text-[#A3FF12]">
                  <Target size={19} />
                </span>
              </div>

              <div className="mt-6 space-y-5">
                <TargetItem
                  icon={Droplets}
                  title="Water target"
                  value={isLoading ? "..." : waterLabel}
                  color="text-sky-400 bg-[#17232b]"
                />

                <TargetItem
                  icon={Utensils}
                  title="Protein target"
                  value={
                    isLoading
                      ? "..."
                      : protein !== null
                      ? `${Math.round(protein)} g`
                      : "--"
                  }
                  color="text-orange-400 bg-[#292016]"
                />

                <TargetItem
                  icon={Activity}
                  title="Carbohydrates"
                  value={
                    isLoading
                      ? "..."
                      : carbs !== null
                      ? `${Math.round(carbs)} g`
                      : "--"
                  }
                  color="text-violet-400 bg-[#211a30]"
                />

                <TargetItem
                  icon={Heart}
                  title="Fat target"
                  value={
                    isLoading
                      ? "..."
                      : fat !== null
                      ? `${Math.round(fat)} g`
                      : "--"
                  }
                  color="text-pink-400 bg-[#2b1924]"
                />
              </div>
            </div>
          </section>

          {/* Wellness tools */}
          <section className="mb-8">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-white">
                  Explore your wellness tools
                </h2>
                <p className="mt-1 text-sm text-zinc-400">
                  Everything you need for your health journey.
                </p>
              </div>

              <span className="rounded-full bg-[#A3FF12]/10 px-3 py-1.5 text-xs font-semibold text-[#A3FF12]">
                {filteredTools.length} tools
              </span>
            </div>

            {filteredTools.length === 0 ? (
              <div className="rounded-2xl border border-[#292929] bg-[#141414] p-8 text-center text-sm text-zinc-400">
                No wellness tools found. Try another search.
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {filteredTools.map((tool) => {
                  const Icon = tool.icon;

                  return (
                    <Link
                      key={tool.name}
                      href={tool.href}
                      className="group rounded-2xl border border-[#292929] bg-[#141414] p-5 shadow-sm transition hover:-translate-y-1 hover:border-[#A3FF12]/30 hover:shadow-lg hover:shadow-black/40"
                    >
                      <div className="flex items-start justify-between">
                        <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${tool.bg} ${tool.color}`}>
                          <Icon size={23} />
                        </div>

                        <ArrowUpRight
                          size={19}
                          className="text-zinc-600 transition group-hover:text-[#A3FF12]"
                        />
                      </div>

                      <p className="mt-5 text-[10px] font-bold tracking-wider text-[#A3FF12]">
                        {tool.tag}
                      </p>

                      <h3 className="mt-1 text-lg font-bold text-white">
                        {tool.name}
                      </h3>

                      <p className="mt-2 text-sm leading-6 text-zinc-400">
                        {tool.description}
                      </p>

                      <p className="mt-5 flex items-center gap-1 text-xs font-semibold text-[#A3FF12]">
                        Explore now
                        <ChevronRight size={15} />
                      </p>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>

          {/* Goals and profile */}
          <section className="mb-8 grid gap-5 lg:grid-cols-2">
            <div className="rounded-2xl border border-[#292929] bg-[#141414] p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-[#211a30] p-2.5 text-violet-400">
                    <Target size={20} />
                  </div>
                  <div>
                    <h3 className="font-bold text-white">
                      Your wellness goals
                    </h3>
                    <p className="text-xs text-zinc-500">
                      Goals from your saved profile
                    </p>
                  </div>
                </div>

                <Link
                  href="/profile"
                  className="text-xs font-semibold text-[#A3FF12]"
                >
                  Edit
                </Link>
              </div>

              <div className="mt-5 flex flex-wrap gap-2">
                {goals.length > 0 ? (
                  goals.map((goal) => (
                    <span
                      key={goal}
                      className="rounded-full bg-[#A3FF12]/10 px-3 py-2 text-xs font-medium text-[#A3FF12]"
                    >
                      {goal}
                    </span>
                  ))
                ) : (
                  <div className="w-full rounded-xl bg-[#1c1c1c] p-4">
                    <p className="text-sm font-medium text-zinc-200">
                      No goals added yet.
                    </p>
                    <Link
                      href="/profile"
                      className="mt-2 inline-block text-xs font-semibold text-[#A3FF12]"
                    >
                      Add your wellness goals
                    </Link>
                  </div>
                )}
              </div>

              <div className="mt-5 flex items-center gap-2 border-t border-[#292929] pt-4 text-xs text-zinc-400">
                <UserRound size={15} className="text-[#A3FF12]" />
                Profile: {name}
              </div>
            </div>

            <div className="rounded-2xl border border-[#292929] bg-[#141414] p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-[#A3FF12]/10 p-2.5 text-[#A3FF12]">
                    <ShieldCheck size={20} />
                  </div>
                  <div>
                    <h3 className="font-bold text-white">
                      Plan status
                    </h3>
                    <p className="text-xs text-zinc-500">
                      Your saved wellness plans
                    </p>
                  </div>
                </div>

                <CheckCircle2 className="text-[#A3FF12]" size={20} />
              </div>

              <div className="mt-5 space-y-4">
                <PlanStatus
                  title="Diet plan"
                  active={Boolean(dashboard.dietPlan)}
                  href="/diet"
                />

                <PlanStatus
                  title="Body analysis"
                  active={Boolean(analysis)}
                  href="/body-analysis"
                />

                <PlanStatus
                  title="Workout history"
                  active={dashboard.workouts.length > 0}
                  href="/gym"
                />
              </div>
            </div>
          </section>

          {/* Recent workouts */}
          <section className="rounded-3xl border border-[#292929] bg-[#141414] p-5 shadow-sm sm:p-6">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-[#A3FF12]/10 p-3 text-[#A3FF12]">
                  <CalendarDays size={21} />
                </div>

                <div>
                  <h2 className="text-lg font-bold text-white">
                    Recent Workout Activity
                  </h2>
                  <p className="mt-1 text-xs text-zinc-400">
                    Your latest saved exercise records
                  </p>
                </div>
              </div>

              <Link
                href="/gym"
                className="text-sm font-semibold text-[#A3FF12] hover:text-[#A3FF12]"
              >
                View gym
                <ArrowUpRight className="ml-1 inline" size={15} />
              </Link>
            </div>

            {isLoading ? (
              <div className="rounded-xl bg-[#1c1c1c] p-7 text-center text-sm text-zinc-400">
                Loading workout history...
              </div>
            ) : recentWorkouts.length === 0 ? (
              <div className="rounded-xl bg-[#1c1c1c] p-7 text-center">
                <Dumbbell className="mx-auto mb-3 text-zinc-600" size={28} />
                <p className="text-sm font-semibold text-zinc-200">
                  No workouts saved yet
                </p>
                <p className="mt-1 text-xs text-zinc-500">
                  Complete an exercise to see your activity here.
                </p>
                <Link
                  href="/gym"
                  className="mt-4 inline-block rounded-xl bg-[#A3FF12] px-4 py-2.5 text-xs font-semibold text-white"
                >
                  Explore exercises
                </Link>
              </div>
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {recentWorkouts.map((workout) => (
                  <div
                    key={workout.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#292929] bg-[#1c1c1c] p-4"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="rounded-xl bg-[#141414] p-2.5 text-[#A3FF12]">
                        <CheckCircle2 size={19} />
                      </div>

                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-zinc-100">
                          {workout.exercise_name}
                        </p>
                        <p className="mt-1 text-xs text-zinc-400">
                          {getDateString(workout.workout_date)} Â· {workout.sets} sets
                          {workout.reps > 0
                            ? ` Â· ${workout.reps} reps`
                            : ""}
                        </p>
                      </div>
                    </div>

                    <span className="shrink-0 rounded-full bg-[#A3FF12]/10 px-2.5 py-1 text-[10px] font-semibold text-[#A3FF12]">
                      Saved
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <footer className="py-8 text-center text-xs text-zinc-500">
            FitLife AI Â· Your personal wellness companion
          </footer>
        </div>
      </main>
    </div>
  );
}

function StatCard({
  title,
  value,
  unit,
  note,
  icon: Icon,
  iconColor,
}: {
  title: string;
  value: string;
  unit: string;
  note: string;
  icon: LucideIcon;
  iconColor: string;
}) {
  return (
    <div className="rounded-2xl border border-[#292929] bg-[#141414] p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-zinc-400">{title}</p>
        <span className={`rounded-xl p-2.5 ${iconColor}`}>
          <Icon size={19} />
        </span>
      </div>

      <div className="mt-4 flex items-baseline gap-2">
        <span className="text-3xl font-bold tracking-tight text-white">
          {value}
        </span>
        <span className="text-xs font-medium text-zinc-500">
          {unit}
        </span>
      </div>

      <p className="mt-2 text-xs text-zinc-500">{note}</p>
    </div>
  );
}

function TargetItem({
  icon: Icon,
  title,
  value,
  color,
}: {
  icon: LucideIcon;
  title: string;
  value: string;
  color: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <div className={`rounded-xl p-2.5 ${color}`}>
        <Icon size={19} />
      </div>

      <div className="flex-1">
        <h4 className="text-sm font-semibold text-zinc-100">
          {title}
        </h4>
      </div>

      <p className="text-sm font-bold text-white">{value}</p>
    </div>
  );
}

function PlanStatus({
  title,
  active,
  href,
}: {
  title: string;
  active: boolean;
  href: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-2">
        <span
          className={`h-2 w-2 rounded-full ${
            active ? "bg-[#A3FF12]/100" : "bg-slate-300"
          }`}
        />
        <p className="text-sm font-medium text-zinc-200">
          {title}
        </p>
      </div>

      <Link
        href={href}
        className="text-xs font-semibold text-[#A3FF12] hover:text-[#A3FF12]"
      >
        {active ? "Open plan" : "Get started"}
      </Link>
    </div>
  );
}










