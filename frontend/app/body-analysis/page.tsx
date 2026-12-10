
"use client";

import { apiFetch } from "@/lib/api";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowLeft,
  Flame,
  HeartPulse,
  Droplets,
  Beef,
  Wheat,
  Scale,
  Target,
  AlertCircle,
} from "lucide-react";

type Profile = {
  name: string;
  age: number;
  gender: string;
  height: number;
  weight: number;
};

type Analysis = {
  bmi: number;
  bmiCategory: string;
  bmr: number;
  tdee: number;
  dailyCalories: number;
  protein: number;
  carbs: number;
  fat: number;
  water: number;
};

export default function BodyAnalysisPage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchAnalysis = async () => {
      try {
        const response = await apiFetch("/body-analysis");
        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Unable to load body analysis"
          );
        }

        setProfile(data.profile);
        setAnalysis(data.analysis);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Something went wrong"
        );
      } finally {
        setLoaded(true);
      }
    };

    void fetchAnalysis();
  }, []);

  if (!loaded) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#090909]">
        <p className="text-sm text-zinc-400">
          Loading your body analysis...
        </p>
      </main>
    );
  }

  if (error || !profile || !analysis) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#090909] px-5">
        <div className="w-full max-w-md rounded-3xl border border-[#292929] bg-[#141414] p-8 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#A3FF12]/10 text-[#A3FF12]">
            <AlertCircle size={27} />
          </div>

          <h1 className="mt-5 text-2xl font-bold text-white">
            {error.includes("Profile")
              ? "Profile required"
              : "Analysis unavailable"}
          </h1>

          <p className="mt-2 text-sm leading-6 text-zinc-400">
            {error || "Please complete your wellness profile first."}
          </p>

          <Link
            href="/profile"
            className="mt-6 inline-flex rounded-xl bg-[#A3FF12] px-5 py-3 text-sm font-semibold text-black hover:bg-[#8de000]"
          >
            Complete my profile
          </Link>

          <div>
            <Link
              href="/"
              className="mt-4 inline-block text-sm text-zinc-400 hover:text-[#A3FF12]"
            >
              Back to dashboard
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const bmi = analysis.bmi;
  const bmr = analysis.bmr;
  const maintenanceCalories = analysis.tdee;
  const goalCalories = analysis.dailyCalories;

  const protein = analysis.protein;
  const carbs = analysis.carbs;
  const fat = analysis.fat;
  const water = analysis.water;
  const fiber = Math.round((goalCalories / 1000) * 14);

  const weightLoss = goalCalories < maintenanceCalories;
  const weightGain = goalCalories > maintenanceCalories;

  const bmiColor =
    bmi < 18.5
      ? "text-orange-600"
      : bmi < 25
        ? "text-[#A3FF12]"
        : "text-orange-600";

  return (
    <main className="min-h-screen bg-[#090909] px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-6xl">
        <Link
          href="/"
          className="mb-7 inline-flex items-center gap-2 text-sm font-medium text-zinc-400 hover:text-[#A3FF12]"
        >
          <ArrowLeft size={17} />
          Back to dashboard
        </Link>

        <section className="mb-8">
          <p className="text-sm font-semibold text-[#A3FF12]">
            YOUR HEALTH AT A GLANCE
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-white">
            Body Analysis
          </h1>
          <p className="mt-2 text-sm text-zinc-400">
            Hello {profile.name}, here is an estimate based on your profile.
          </p>
        </section>

        <section className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            title="Body Mass Index"
            value={bmi.toFixed(1)}
            subtitle={analysis.bmiCategory}
            icon={Scale}
          />
          <MetricCard
            title="BMR"
            value={bmr.toLocaleString("en-IN")}
            subtitle="Estimated resting kcal/day"
            icon={Flame}
          />
          <MetricCard
            title="Maintenance calories"
            value={maintenanceCalories.toLocaleString("en-IN")}
            subtitle="Estimated kcal/day"
            icon={Activity}
          />
          <MetricCard
            title="Goal calories"
            value={goalCalories.toLocaleString("en-IN")}
            subtitle="Estimated kcal/day"
            icon={Target}
          />
        </section>

        <section className="mb-6 grid gap-5 lg:grid-cols-2">
          <div className="rounded-3xl border border-[#292929] bg-[#141414] p-6 sm:p-7">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-[#A3FF12]/10 p-3 text-[#A3FF12]">
                <HeartPulse size={22} />
              </div>
              <div>
                <h2 className="font-bold text-white">BMI overview</h2>
                <p className="text-xs text-zinc-500">
                  Adult BMI screening estimate
                </p>
              </div>
            </div>

            <div className="mt-7 text-center">
              <p className={`text-5xl font-bold ${bmiColor}`}>
                {bmi.toFixed(1)}
              </p>
              <p className={`mt-2 text-sm font-semibold ${bmiColor}`}>
                {analysis.bmiCategory}
              </p>
            </div>

            <div className="mt-7">
              <div className="flex h-3 overflow-hidden rounded-full">
                <div className="w-[25%] bg-orange-300" />
                <div className="w-[25%] bg-emerald-400" />
                <div className="w-[25%] bg-yellow-400" />
                <div className="w-[25%] bg-red-400" />
              </div>
              <div className="mt-2 grid grid-cols-4 text-center text-[10px] text-zinc-500">
                <span>Below 18.5</span>
                <span>18.5–24.9</span>
                <span>25–29.9</span>
                <span>30+</span>
              </div>
            </div>

            <p className="mt-6 text-xs leading-5 text-zinc-400">
              BMI is a screening measure, not a diagnosis. It does not directly
              measure body fat or distinguish muscle from fat.
            </p>
          </div>

          <div className="rounded-3xl border border-[#292929] bg-[#141414] p-6 sm:p-7">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-[#292016] p-3 text-orange-600">
                <Flame size={22} />
              </div>
              <div>
                <h2 className="font-bold text-white">
                  Daily energy estimate
                </h2>
                <p className="text-xs text-zinc-500">
                  Based on your activity level
                </p>
              </div>
            </div>

            <div className="mt-7 space-y-5">
              <EnergyRow label="Resting energy (BMR)" value={bmr} />
              <EnergyRow
                label="Maintenance (TDEE)"
                value={maintenanceCalories}
              />
              <div className="rounded-2xl bg-[#A3FF12]/10 p-5">
                <p className="text-xs font-semibold text-[#A3FF12]">
                  ESTIMATED DAILY GOAL
                </p>
                <p className="mt-2 text-3xl font-bold text-[#A3FF12]">
                  {goalCalories.toLocaleString("en-IN")} kcal
                </p>
                <p className="mt-1 text-xs text-[#A3FF12]">
                  {weightLoss
                    ? "Estimated calorie deficit"
                    : weightGain
                      ? "Estimated calorie surplus"
                      : "Estimated maintenance target"}
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="mb-6">
          <div className="mb-4">
            <h2 className="text-xl font-bold text-white">
              Daily nutrition targets
            </h2>
            <p className="mt-1 text-sm text-zinc-400">
              Approximate starting targets based on your body weight and energy
              estimate.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <NutritionCard
              title="Protein"
              value={`${protein} g`}
              description="Estimated daily target"
              icon={Beef}
              color="bg-[#292016] text-orange-600"
            />
            <NutritionCard
              title="Carbohydrates"
              value={`${carbs} g`}
              description="Estimated daily target"
              icon={Wheat}
              color="bg-yellow-50 text-yellow-600"
            />
            <NutritionCard
              title="Fat"
              value={`${fat} g`}
              description="Estimated daily target"
              icon={Flame}
              color="bg-[#211a30] text-violet-600"
            />
            <NutritionCard
              title="Fiber"
              value={`${fiber} g`}
              description="Approximate daily target"
              icon={LeafIcon}
              color="bg-[#A3FF12]/10 text-[#A3FF12]"
            />
          </div>
        </section>

        <section className="mb-6 rounded-3xl border border-[#292929] bg-[#141414] p-6 sm:p-7">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-[#17232b] p-3 text-sky-600">
              <Droplets size={22} />
            </div>
            <div>
              <h2 className="font-bold text-white">Water guidance</h2>
              <p className="text-xs text-zinc-500">
                Approximate daily fluid starting point
              </p>
            </div>
          </div>

          <p className="mt-5 text-3xl font-bold text-white">
            {water.toLocaleString("en-IN")} ml
          </p>
          <p className="mt-1 text-sm text-zinc-400">
            About {(water / 1000).toFixed(1)} litres per day
          </p>
          <p className="mt-3 text-xs leading-5 text-zinc-500">
            Fluid needs vary with climate, activity, food, pregnancy and health
            conditions. This estimate is not appropriate for everyone.
          </p>
        </section>

        <section className="rounded-2xl border border-amber-100 bg-[#2b2417] p-5">
          <h3 className="font-semibold text-amber-900">
            Important health note
          </h3>
          <p className="mt-2 text-xs leading-6 text-amber-800">
            These numbers are estimates for general wellness, not medical
            advice. The calorie adjustment and nutrition targets are starting
            points, not prescriptions. Individual needs vary. Consult a
            qualified healthcare professional or registered dietitian before
            making major dietary changes, especially if you have a medical
            condition or a history of disordered eating.
          </p>
          {profile.gender === "other" && (
            <p className="mt-2 text-xs leading-5 text-amber-800">
              The BMR estimate uses a simplified formula and may not reflect
              your individual needs.
            </p>
          )}
        </section>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/profile"
            className="rounded-xl border border-[#292929] bg-[#141414] px-5 py-3 text-sm font-semibold text-zinc-200 hover:bg-[#1c1c1c]"
          >
            Edit profile
          </Link>
          <Link
            href="/diet"
            className="rounded-xl bg-[#A3FF12] px-5 py-3 text-sm font-semibold text-black hover:bg-[#8de000]"
          >
            Open Diet Planner
          </Link>
        </div>
      </div>
    </main>
  );
}

function MetricCard({
  title,
  value,
  subtitle,
  icon: Icon,
}: {
  title: string;
  value: string;
  subtitle: string;
  icon: React.ElementType;
}) {
  return (
    <div className="rounded-2xl border border-[#292929] bg-[#141414] p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-zinc-400">{title}</p>
        <span className="rounded-xl bg-[#A3FF12]/10 p-2.5 text-[#A3FF12]">
          <Icon size={19} />
        </span>
      </div>
      <p className="mt-5 text-3xl font-bold tracking-tight text-white">
        {value}
      </p>
      <p className="mt-2 text-xs text-zinc-500">{subtitle}</p>
    </div>
  );
}

function EnergyRow({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-sm text-zinc-400">{label}</span>
      <span className="font-bold text-white">
        {Math.round(value).toLocaleString("en-IN")} kcal
      </span>
    </div>
  );
}

function NutritionCard({
  title,
  value,
  description,
  icon: Icon,
  color,
}: {
  title: string;
  value: string;
  description: string;
  icon: React.ElementType;
  color: string;
}) {
  return (
    <div className="rounded-2xl border border-[#292929] bg-[#141414] p-5">
      <div className={`mb-4 flex h-10 w-10 items-center justify-center rounded-xl ${color}`}>
        <Icon size={20} />
      </div>
      <p className="text-sm font-medium text-zinc-400">{title}</p>
      <p className="mt-2 text-2xl font-bold text-white">{value}</p>
      <p className="mt-1 text-xs text-zinc-500">{description}</p>
    </div>
  );
}

function LeafIcon(props: React.ComponentProps<"svg">) {
  return <Activity {...props} />;
}
