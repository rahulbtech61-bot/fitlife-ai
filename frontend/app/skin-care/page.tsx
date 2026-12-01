
"use client";
import { apiFetch } from "@/lib/api";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Sun,
  Moon,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
  Circle,
  Heart,
  Info,
  Droplets,
  FlaskConical,
  Utensils,
  Leaf,
  Activity,
  CalendarDays,
  Clock,
  ChevronRight,
  Flower2,
  Apple,
} from "lucide-react";

const API = "http://localhost:5000/api/skincare";

const skinTypes = [
  "Normal",
  "Dry",
  "Oily",
  "Combination",
  "Sensitive",
];

const skinConcerns = [
  "Acne",
  "Dark spots",
  "Dryness",
  "Uneven texture",
  "Redness",
  "Dullness",
];

type SkinTask = {
  title: string;
  description: string;
  time: string;
};

type Product = {
  name: string;
  category: string;
  purpose: string;
  when: string;
  how: string;
  frequency: string;
  caution: string;
  recommended: boolean;
};

type SkinPlanResponse = {
  success: boolean;
  plan: {
    skin_type: string;
    concerns: string[] | string;
    is_sensitive: number | boolean;
    sunscreen_usage: string;
    completed_tasks: string[] | string;
    routine_visible: number | boolean;
  } | null;
};

function parseArray(value: unknown): string[] {
  if (Array.isArray(value)) return value;

  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  return [];
}

export default function SkinCarePage() {
  const [skinType, setSkinType] = useState("Normal");
  const [concerns, setConcerns] = useState<string[]>([]);
  const [sensitive, setSensitive] = useState(false);
  const [sunscreen, setSunscreen] = useState("Sometimes");
  const [routineVisible, setRoutineVisible] = useState(false);
  const [completed, setCompleted] = useState<string[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [activeTab, setActiveTab] = useState("Overview");

  // Load saved skincare profile
  useEffect(() => {
    async function loadSkinPlan() {
      try {
        const response = await apiFetch(API);
        const data: SkinPlanResponse = await response.json();

        if (!response.ok) {
          throw new Error("Unable to load skincare plan");
        }

        if (data.plan) {
          setSkinType(data.plan.skin_type || "Normal");
          setConcerns(parseArray(data.plan.concerns));
          setSensitive(Boolean(data.plan.is_sensitive));
          setSunscreen(
            data.plan.sunscreen_usage || "Sometimes"
          );
          setCompleted(
            parseArray(data.plan.completed_tasks)
          );
          setRoutineVisible(
            Boolean(Number(data.plan.routine_visible))
          );
        }
      } catch (error) {
        console.error(error);
        setSaveMessage("Unable to load saved skincare plan.");
      } finally {
        setIsLoading(false);
      }
    }

    loadSkinPlan();
  }, []);

  function toggleConcern(concern: string) {
    setConcerns((current) =>
      current.includes(concern)
        ? current.filter((item) => item !== concern)
        : [...current, concern]
    );
  }

  // Personalized ingredient recommendations
  const isSensitiveSkin =
    sensitive || skinType === "Sensitive" || concerns.includes("Redness");

  const cleanser =
    skinType === "Oily"
      ? "Gentle foaming cleanser"
      : skinType === "Dry"
      ? "Hydrating cream cleanser"
      : isSensitiveSkin
      ? "Fragrance-free gentle cleanser"
      : "Balanced gentle cleanser";

  const moisturizer =
    skinType === "Oily"
      ? "Lightweight gel moisturizer"
      : skinType === "Dry"
      ? "Rich barrier-support moisturizer"
      : isSensitiveSkin
      ? "Fragrance-free barrier moisturizer"
      : "Daily balancing moisturizer";

  const selectedSerum =
    concerns.includes("Dark spots") || concerns.includes("Dullness")
      ? "Vitamin C Serum"
      : concerns.includes("Acne") || skinType === "Oily"
      ? "Niacinamide Serum"
      : concerns.includes("Dryness") || skinType === "Dry"
      ? "Hyaluronic Acid Serum"
      : "Niacinamide Serum";

  const targetedTreatment =
    concerns.includes("Acne")
      ? "Salicylic Acid"
      : concerns.includes("Uneven texture") ||
        concerns.includes("Dark spots")
      ? "Retinol"
      : "Barrier Repair Care";

  const products: Product[] = [
    {
      name: cleanser,
      category: "CLEANSING",
      purpose:
        "Removes everyday dirt, oil and impurities without unnecessary harsh scrubbing.",
      when: "Morning and evening",
      how: "Wet your face, gently massage a small amount and rinse with comfortable lukewarm water.",
      frequency: "Daily, as tolerated",
      caution: "Avoid cleansers that leave your skin feeling tight or irritated.",
      recommended: true,
    },
    {
      name: "Vitamin C Serum",
      category: "ANTIOXIDANT SERUM",
      purpose:
        "An antioxidant ingredient commonly used to support a more even-looking complexion and address dullness.",
      when: "Morning",
      how: "After cleansing, apply according to the product label, then moisturize and use sunscreen.",
      frequency: "Introduce gradually according to product instructions",
      caution:
        "May irritate sensitive skin. Patch test first and stop if irritation occurs.",
      recommended:
        !isSensitiveSkin &&
        (concerns.includes("Dark spots") ||
          concerns.includes("Dullness")),
    },
    {
      name: "Niacinamide Serum",
      category: "BALANCING SERUM",
      purpose:
        "A form of vitamin B3 used in skincare for oil-balance, visible pores and uneven-looking skin.",
      when: "Morning or evening",
      how: "Apply after cleansing and before moisturizer, following the product directions.",
      frequency: "Start with a low-strength product as directed",
      caution:
        "Choose a gentle formulation and avoid introducing multiple active products together.",
      recommended: selectedSerum === "Niacinamide Serum",
    },
    {
      name: "Hyaluronic Acid Serum",
      category: "HYDRATION SERUM",
      purpose:
        "Helps attract and retain water in the skin, improving the feeling of hydration.",
      when: "Morning or evening",
      how: "Apply as directed, commonly on slightly damp skin, then use moisturizer.",
      frequency: "Daily if tolerated",
      caution:
        "Use moisturizer afterward to support skin hydration.",
      recommended: selectedSerum === "Hyaluronic Acid Serum",
    },
    {
      name: "Salicylic Acid",
      category: "EXFOLIATING ACTIVE",
      purpose:
        "An exfoliating ingredient used in products for acne-prone and oily skin.",
      when: "Evening",
      how: "Choose a suitable product and follow its label. Start slowly rather than using it every night immediately.",
      frequency: "Gradually introduce as directed",
      caution:
        "Can cause dryness and irritation. Avoid combining several exfoliating actives at once.",
      recommended:
        !isSensitiveSkin && concerns.includes("Acne"),
    },
    {
      name: "Retinol",
      category: "NIGHTTIME ACTIVE",
      purpose:
        "A vitamin A derivative used in skincare for fine lines, uneven texture and certain pigmentation concerns.",
      when: "Evening only",
      how: "Only consider a suitable beginner formulation with gradual introduction and professional guidance when needed. Use moisturizer and daytime sunscreen.",
      frequency: "Start gradually according to product directions",
      caution:
        "Can irritate skin. Avoid retinoids during pregnancy; consult a healthcare professional when planning pregnancy or breastfeeding. Do not combine with multiple strong actives without guidance.",
      recommended:
        !isSensitiveSkin &&
        (concerns.includes("Uneven texture") ||
          concerns.includes("Dark spots")),
    },
    {
      name: moisturizer,
      category: "MOISTURIZATION",
      purpose:
        "Helps support the skin barrier and reduce moisture loss.",
      when: "Morning and evening",
      how: "Apply an appropriate amount after serum or treatment.",
      frequency: "Daily",
      caution:
        "Choose a non-irritating product that feels comfortable on your skin.",
      recommended: true,
    },
    {
      name: "Broad-spectrum SPF 30+ Sunscreen",
      category: "SUN PROTECTION",
      purpose:
        "Protects skin from harmful UV exposure and helps prevent further sun-related pigmentation.",
      when: "Every morning",
      how: "Apply generously as directed. Reapply according to label directions, especially outdoors.",
      frequency: "Daily",
      caution:
        "Choose a sunscreen you can comfortably use consistently.",
      recommended: true,
    },
  ];

  const foodGroups = [
    {
      name: "Vitamin C Foods",
      foods: "Amla, guava, oranges, kiwi and bell peppers",
      purpose:
        "Vitamin C supports normal collagen formation and helps protect cells from oxidative stress.",
      icon: Apple,
    },
    {
      name: "Protein-rich Foods",
      foods: "Eggs, paneer, tofu, dal, beans, fish and chicken",
      purpose:
        "Protein provides amino acids used by the body to maintain and build tissues.",
      icon: Utensils,
    },
    {
      name: "Healthy Fats",
      foods: "Walnuts, almonds, flaxseeds, chia seeds and fish",
      purpose:
        "Provide essential fatty acids as part of a balanced diet.",
      icon: Heart,
    },
    {
      name: "Colourful Vegetables",
      foods: "Carrots, tomatoes, spinach, broccoli and sweet potatoes",
      purpose:
        "Provide a variety of vitamins, minerals and antioxidants.",
      icon: Leaf,
    },
  ];

  const morningRoutine: SkinTask[] = [
    {
      title: "Gentle Cleanser",
      description: `Clean your face with a gentle cleanser suitable for ${skinType.toLowerCase()} skin.`,
      time: "1 minute",
    },
    {
      title: "Morning Serum",
      description: `Your suggested serum is ${selectedSerum}. Follow its product instructions and patch test first.`,
      time: "1 minute",
    },
    {
      title: "Moisturizer",
      description: `Apply ${moisturizer.toLowerCase()} to help support your skin barrier.`,
      time: "1 minute",
    },
    {
      title: "Sunscreen SPF 30+",
      description:
        "Apply broad-spectrum sunscreen and reapply according to the product directions.",
      time: "2 minutes",
    },
  ];

  const eveningRoutine: SkinTask[] = [
    {
      title: "Cleanser",
      description:
        "Wash away sunscreen, dirt and daily impurities with a gentle cleanser.",
      time: "1 minute",
    },
    {
      title: "Targeted Care",
      description: isSensitiveSkin
        ? "Focus on gentle barrier-support care. Avoid strong actives until your skin is comfortable."
        : `Your selected concern suggests exploring ${targetedTreatment}. Introduce only if suitable and follow product directions.`,
      time: "1 minute",
    },
    {
      title: "Moisturizer",
      description:
        "Finish with a suitable moisturizer to support the skin barrier.",
      time: "1 minute",
    },
  ];

  const concernAdvice: string[] = [];

  if (concerns.includes("Acne")) {
    concernAdvice.push(
      "A suitable salicylic acid product may be worth discussing for acne-prone skin. Persistent or painful acne should be assessed by a dermatologist."
    );
  }

  if (concerns.includes("Dark spots")) {
    concernAdvice.push(
      "Consistent sunscreen use is important. A dermatologist can help assess persistent pigmentation and suitable treatments."
    );
  }

  if (concerns.includes("Dryness")) {
    concernAdvice.push(
      "Use a gentle cleanser and a moisturizer that supports the skin barrier. Avoid harsh scrubs."
    );
  }

  if (concerns.includes("Uneven texture")) {
    concernAdvice.push(
      "Introduce exfoliating or retinoid products cautiously, one at a time, and stop if irritation occurs."
    );
  }

  if (concerns.includes("Redness") || isSensitiveSkin) {
    concernAdvice.push(
      "Keep the routine simple. Choose fragrance-free products and avoid introducing several new actives together."
    );
  }

  if (concerns.includes("Dullness")) {
    concernAdvice.push(
      "Consistent cleansing, moisturizing and sun protection are a sensible starting point."
    );
  }

  const totalTasks = morningRoutine.length + eveningRoutine.length;
  const progress = Math.round(
    (completed.length / totalTasks) * 100
  );

  function getSkinAdvice() {
    if (isSensitiveSkin) {
      return "Keep your skincare routine simple. Prefer gentle, fragrance-free products and introduce new products one at a time.";
    }

    if (skinType === "Dry") {
      return "Focus on gentle cleansing, hydrating ingredients and a richer moisturizer.";
    }

    if (skinType === "Oily") {
      return "Choose a gentle cleanser, lightweight moisturizer and suitable non-comedogenic products.";
    }

    if (skinType === "Combination") {
      return "Use gentle products and adjust moisturizer quantity according to how different areas of your face feel.";
    }

    return "Maintain a simple routine with gentle cleansing, moisturizing and daily sun protection.";
  }

  // Save profile and routine into existing MySQL table
  async function saveSkinPlan(
    overrides?: {
      nextRoutineVisible?: boolean;
      nextCompleted?: string[];
    }
  ) {
    setIsSaving(true);
    setSaveMessage("");

    const payload = {
      skinType,
      concerns,
      sensitive,
      sunscreen,
      completed: overrides?.nextCompleted ?? completed,
      routineVisible:
        overrides?.nextRoutineVisible ?? routineVisible,
    };

    try {
      const response = await apiFetch(API, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to save skincare plan");
      }

      setSaveMessage("Skincare plan saved successfully!");
    } catch (error) {
      console.error(error);
      setSaveMessage(
        error instanceof Error
          ? error.message
          : "Unable to save skincare plan"
      );
    } finally {
      setIsSaving(false);
    }
  }

  function generateRoutine() {
    const nextCompleted: string[] = [];

    setRoutineVisible(true);
    setCompleted(nextCompleted);
    setActiveTab("Routine");

    saveSkinPlan({
      nextRoutineVisible: true,
      nextCompleted,
    });
  }

  function toggleTask(id: string) {
    const nextCompleted = completed.includes(id)
      ? completed.filter((item) => item !== id)
      : [...completed, id];

    setCompleted(nextCompleted);

    saveSkinPlan({
      nextCompleted,
      nextRoutineVisible: true,
    });
  }

  const tabs = [
    "Overview",
    "Skin Food",
    "Products",
    "Routine",
  ];

  return (
    <main className="min-h-screen bg-[#090909] px-4 py-6 sm:px-7 lg:px-10">
      <div className="mx-auto max-w-7xl">

        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-zinc-400 transition hover:text-[#A3FF12]"
        >
          <ArrowLeft size={17} />
          Back to dashboard
        </Link>

        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm font-bold tracking-wide text-[#A3FF12]">
              <Sparkles size={17} />
              PERSONAL CARE
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Skin Care & Nutrition
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">
              Explore personalized skincare ingredients, food suggestions and daily routines.
            </p>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-[#A3FF12]/30 bg-[#141414] px-4 py-3 shadow-sm">
            <div className="rounded-xl bg-[#A3FF12]/10 p-2.5 text-[#A3FF12]">
              <Heart size={21} />
            </div>
            <div>
              <p className="font-bold text-white">{skinType}</p>
              <p className="text-xs text-zinc-400">Skin profile</p>
            </div>
          </div>
        </div>

        {isLoading ? (
          <div className="rounded-3xl border border-[#292929] bg-[#141414] p-10 text-center text-sm text-zinc-400 shadow-sm">
            Loading your skincare plan...
          </div>
        ) : (
          <>
            <div className="mb-6 grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-[#292929] bg-[#141414] p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-zinc-400">Skin type</p>
                  <Heart className="text-[#A3FF12]" size={21} />
                </div>
                <p className="mt-3 text-2xl font-bold text-white">{skinType}</p>
                <p className="mt-1 text-xs text-zinc-500">Your skin profile</p>
              </div>

              <div className="rounded-2xl border border-[#292929] bg-[#141414] p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-zinc-400">Skin concerns</p>
                  <Activity className="text-sky-600" size={21} />
                </div>
                <p className="mt-3 text-2xl font-bold text-white">
                  {concerns.length}
                </p>
                <p className="mt-1 text-xs text-zinc-500">Selected concerns</p>
              </div>

              <div className="rounded-2xl border border-[#292929] bg-[#141414] p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-zinc-400">Routine progress</p>
                  <ShieldCheck className="text-[#A3FF12]" size={21} />
                </div>
                <p className="mt-3 text-2xl font-bold text-white">
                  {routineVisible ? `${progress}%` : "Not started"}
                </p>
                <p className="mt-1 text-xs text-zinc-500">
                  {completed.length} of {totalTasks} tasks completed
                </p>
              </div>
            </div>

            <div className="grid items-start gap-6 lg:grid-cols-[0.85fr_1.15fr]">

              {/* Profile form */}
              <section className="rounded-3xl border border-[#292929] bg-[#141414] p-5 shadow-sm sm:p-7">
                <div className="mb-6 flex items-center gap-3">
                  <div className="rounded-xl bg-[#A3FF12]/10 p-3 text-[#A3FF12]">
                    <Heart size={22} />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-white">
                      Your Skin Profile
                    </h2>
                    <p className="mt-1 text-xs text-zinc-400">
                      Personalize your skincare recommendations.
                    </p>
                  </div>
                </div>

                <div className="mt-6">
                  <label className="mb-3 block text-sm font-semibold text-zinc-100">
                    1. What is your skin type?
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    {skinTypes.map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setSkinType(type)}
                        className={`rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                          skinType === type
                            ? "border-emerald-600 bg-[#A3FF12]/10 text-[#A3FF12]"
                            : "border-[#292929] text-zinc-300 hover:border-emerald-300"
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-6">
                  <label className="mb-3 block text-sm font-semibold text-zinc-100">
                    2. What are your skin concerns?
                  </label>
                  <p className="mb-3 text-xs text-zinc-500">
                    Select all that apply.
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    {skinConcerns.map((concern) => {
                      const active = concerns.includes(concern);

                      return (
                        <button
                          key={concern}
                          type="button"
                          onClick={() => toggleConcern(concern)}
                          className={`flex items-center gap-2 rounded-xl border px-3 py-3 text-left text-sm transition ${
                            active
                              ? "border-emerald-600 bg-[#A3FF12]/10 text-[#A3FF12]"
                              : "border-[#292929] text-zinc-300 hover:border-emerald-300"
                          }`}
                        >
                          {active ? (
                            <CheckCircle2 size={17} />
                          ) : (
                            <Circle size={17} />
                          )}
                          {concern}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-6">
                  <label className="mb-3 block text-sm font-semibold text-zinc-100">
                    3. Is your skin easily irritated?
                  </label>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => setSensitive(true)}
                      className={`flex-1 rounded-xl border px-4 py-3 text-sm font-medium ${
                        sensitive
                          ? "border-emerald-600 bg-[#A3FF12]/10 text-[#A3FF12]"
                          : "border-[#292929] text-zinc-300"
                      }`}
                    >
                      Yes
                    </button>
                    <button
                      type="button"
                      onClick={() => setSensitive(false)}
                      className={`flex-1 rounded-xl border px-4 py-3 text-sm font-medium ${
                        !sensitive
                          ? "border-emerald-600 bg-[#A3FF12]/10 text-[#A3FF12]"
                          : "border-[#292929] text-zinc-300"
                      }`}
                    >
                      No
                    </button>
                  </div>
                </div>

                <div className="mt-6">
                  <label className="mb-3 block text-sm font-semibold text-zinc-100">
                    4. How often do you use sunscreen?
                  </label>
                  <select
                    value={sunscreen}
                    onChange={(event) => setSunscreen(event.target.value)}
                    className="w-full rounded-xl border border-[#292929] bg-[#141414] px-4 py-3 text-sm outline-none focus:border-emerald-500"
                  >
                    <option>Daily</option>
                    <option>Sometimes</option>
                    <option>Never</option>
                  </select>
                </div>

                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => saveSkinPlan()}
                  className="mt-7 w-full rounded-xl border border-emerald-200 bg-[#141414] px-5 py-3 text-sm font-semibold text-[#A3FF12] transition hover:bg-[#A3FF12]/10 disabled:opacity-60"
                >
                  {isSaving ? "Saving..." : "Save Skin Profile"}
                </button>

                <button
                  type="button"
                  disabled={isSaving}
                  onClick={generateRoutine}
                  className="mt-3 w-full rounded-xl bg-[#A3FF12] px-5 py-4 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800 disabled:opacity-60"
                >
                  {isSaving ? "Saving..." : "Generate My Skin Routine"}
                </button>

                {saveMessage && (
                  <p
                    className={`mt-3 text-center text-sm ${
                      saveMessage.toLowerCase().includes("success")
                        ? "text-[#A3FF12]"
                        : "text-red-600"
                    }`}
                  >
                    {saveMessage}
                  </p>
                )}
              </section>

              {/* Recommendation panel */}
              <section className="min-w-0">
                <div className="overflow-hidden rounded-3xl bg-[#153f32] p-6 text-white shadow-sm sm:p-7">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold tracking-wider text-emerald-200">
                        PERSONALIZED FOR YOU
                      </p>
                      <h2 className="mt-2 text-2xl font-bold">
                        Your Skin Care Guide
                      </h2>
                      <p className="mt-2 text-sm leading-6 text-emerald-100">
                        Recommendations based on your {skinType.toLowerCase()} skin profile.
                      </p>
                    </div>
                    <div className="rounded-2xl bg-[#141414]/10 p-3">
                      <Sparkles size={27} />
                    </div>
                  </div>

                  <p className="mt-5 border-t border-white/15 pt-5 text-sm leading-6 text-emerald-50">
                    {getSkinAdvice()}
                  </p>
                </div>

                <div className="mt-5 flex flex-wrap gap-2 rounded-2xl border border-[#292929] bg-[#141414] p-2 shadow-sm">
                  {tabs.map((tab) => (
                    <button
                      key={tab}
                      onClick={() => setActiveTab(tab)}
                      className={`flex-1 rounded-xl px-3 py-3 text-xs font-semibold transition sm:text-sm ${
                        activeTab === tab
                          ? "bg-[#A3FF12] text-white"
                          : "text-zinc-400 hover:bg-[#A3FF12]/10 hover:text-[#A3FF12]"
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>

                {/* Overview */}
                {activeTab === "Overview" && (
                  <div className="mt-5 space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      {[
                        {
                          title: "Skin Food",
                          desc: "Nutrition suggestions and balanced food choices.",
                          icon: Utensils,
                          tab: "Skin Food",
                          bg: "bg-[#292016]",
                          color: "text-orange-600",
                        },
                        {
                          title: "Skincare Products",
                          desc: "Serums, moisturizer and sun protection.",
                          icon: FlaskConical,
                          tab: "Products",
                          bg: "bg-[#17232b]",
                          color: "text-sky-600",
                        },
                        {
                          title: "Morning Routine",
                          desc: "Cleanser, serum, moisturizer and sunscreen.",
                          icon: Sun,
                          tab: "Routine",
                          bg: "bg-[#2b2417]",
                          color: "text-amber-600",
                        },
                        {
                          title: "Night Routine",
                          desc: "Cleanser, targeted care and moisturizer.",
                          icon: Moon,
                          tab: "Routine",
                          bg: "bg-[#211a30]",
                          color: "text-violet-600",
                        },
                      ].map((item) => (
                        <button
                          key={item.title}
                          onClick={() => setActiveTab(item.tab)}
                          className="rounded-2xl border border-[#292929] bg-[#141414] p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-md"
                        >
                          <div className={`mb-4 inline-flex rounded-xl p-3 ${item.bg} ${item.color}`}>
                            <item.icon size={22} />
                          </div>
                          <h3 className="font-bold text-white">
                            {item.title}
                          </h3>
                          <p className="mt-2 text-xs leading-5 text-zinc-400">
                            {item.desc}
                          </p>
                          <p className="mt-4 flex items-center gap-1 text-xs font-semibold text-[#A3FF12]">
                            Explore <ChevronRight size={14} />
                          </p>
                        </button>
                      ))}
                    </div>

                    <div className="rounded-2xl border border-[#A3FF12]/30 bg-[#A3FF12]/10 p-5">
                      <div className="flex items-center gap-2 text-[#A3FF12]">
                        <ShieldCheck size={20} />
                        <h3 className="font-bold">Your suggested products</h3>
                      </div>
                      <p className="mt-3 text-sm leading-6 text-emerald-900">
                        {cleanser}, {selectedSerum}, {moisturizer} and broad-spectrum sunscreen.
                      </p>
                      <button
                        onClick={() => setActiveTab("Products")}
                        className="mt-4 rounded-xl bg-[#A3FF12] px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-800"
                      >
                        View product guide
                      </button>
                    </div>
                  </div>
                )}

                {/* Skin food */}
                {activeTab === "Skin Food" && (
                  <div className="mt-5 space-y-4">
                    <div className="rounded-2xl border border-[#A3FF12]/30 bg-[#A3FF12]/10 p-5">
                      <div className="flex items-center gap-2 text-[#A3FF12]">
                        <Utensils size={21} />
                        <h3 className="font-bold">Skin Nutrition Guide</h3>
                      </div>
                      <p className="mt-2 text-sm leading-6 text-emerald-900">
                        A balanced diet with protein, healthy fats, fruits and vegetables supports general health and normal skin function. No single food guarantees clear skin.
                      </p>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      {foodGroups.map((food) => (
                        <article
                          key={food.name}
                          className="rounded-2xl border border-[#292929] bg-[#141414] p-5 shadow-sm"
                        >
                          <div className="mb-4 inline-flex rounded-xl bg-[#A3FF12]/10 p-3 text-[#A3FF12]">
                            <food.icon size={22} />
                          </div>
                          <h3 className="font-bold text-white">
                            {food.name}
                          </h3>
                          <p className="mt-3 text-sm leading-6 text-zinc-200">
                            {food.foods}
                          </p>
                          <p className="mt-3 border-t border-[#292929] pt-3 text-xs leading-5 text-zinc-400">
                            {food.purpose}
                          </p>
                        </article>
                      ))}
                    </div>

                    <div className="rounded-2xl border border-amber-100 bg-[#2b2417] p-5">
                      <h3 className="font-bold text-amber-900">
                        Nutrition reminder
                      </h3>
                      <p className="mt-2 text-sm leading-6 text-amber-900">
                        Avoid starting vitamins or supplements only for skin concerns without checking whether you need them. Food is not a replacement for appropriate treatment.
                      </p>
                    </div>
                  </div>
                )}

                {/* Product and ingredient guide */}
                {activeTab === "Products" && (
                  <div className="mt-5 space-y-4">
                    <div className="rounded-2xl border border-[#A3FF12]/30 bg-[#A3FF12]/10 p-5">
                      <h3 className="font-bold text-emerald-900">
                        Your suggested serum
                      </h3>
                      <p className="mt-2 text-lg font-bold text-[#A3FF12]">
                        {selectedSerum}
                      </p>
                      <p className="mt-2 text-sm leading-6 text-emerald-900">
                        This is a starting suggestion based on your selected profile, not a diagnosis or guaranteed treatment.
                      </p>
                    </div>

                    {products.map((product) => (
                      <article
                        key={product.name + product.category}
                        className="rounded-2xl border border-[#292929] bg-[#141414] p-5 shadow-sm"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 items-start gap-3">
                            <div className="rounded-xl bg-[#A3FF12]/10 p-3 text-[#A3FF12]">
                              <FlaskConical size={22} />
                            </div>
                            <div>
                              <p className="text-[10px] font-bold tracking-wider text-[#A3FF12]">
                                {product.category}
                              </p>
                              <h3 className="mt-1 font-bold text-white">
                                {product.name}
                              </h3>
                            </div>
                          </div>

                          {product.recommended && (
                            <span className="shrink-0 rounded-full bg-[#A3FF12]/10 px-2.5 py-1 text-[10px] font-semibold text-[#A3FF12]">
                              Suggested
                            </span>
                          )}
                        </div>

                        <p className="mt-4 text-sm leading-6 text-zinc-400">
                          {product.purpose}
                        </p>

                        <div className="mt-4 grid gap-3 sm:grid-cols-2">
                          <div className="rounded-xl bg-[#1c1c1c] p-3">
                            <p className="text-xs font-bold text-zinc-200">
                              When to use
                            </p>
                            <p className="mt-2 text-xs leading-5 text-zinc-400">
                              {product.when}
                            </p>
                          </div>
                          <div className="rounded-xl bg-[#1c1c1c] p-3">
                            <p className="text-xs font-bold text-zinc-200">
                              Frequency
                            </p>
                            <p className="mt-2 text-xs leading-5 text-zinc-400">
                              {product.frequency}
                            </p>
                          </div>
                        </div>

                        <div className="mt-3 rounded-xl bg-[#1c1c1c] p-3">
                          <p className="text-xs font-bold text-zinc-200">
                            How to use
                          </p>
                          <p className="mt-2 text-xs leading-5 text-zinc-400">
                            {product.how}
                          </p>
                        </div>

                        <p className="mt-3 flex gap-2 text-xs leading-5 text-amber-800">
                          <Info size={15} className="mt-0.5 shrink-0" />
                          {product.caution}
                        </p>
                      </article>
                    ))}
                  </div>
                )}

                {/* Routine */}
                {activeTab === "Routine" && (
                  <div className="mt-5 rounded-2xl border border-[#292929] bg-[#141414] p-5 shadow-sm sm:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="text-lg font-bold text-white">
                          Your Daily Skin Care Checklist
                        </h3>
                        <p className="mt-1 text-xs text-zinc-400">
                          Complete tasks and your progress will be saved.
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-bold text-[#A3FF12]">
                          {progress}%
                        </p>
                        <p className="text-xs text-zinc-500">
                          {completed.length}/{totalTasks} completed
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 h-2 overflow-hidden rounded-full bg-[#222222]">
                      <div
                        className="h-full rounded-full bg-[#A3FF12] transition-all"
                        style={{ width: `${progress}%` }}
                      />
                    </div>

                    <div className="mt-6 space-y-7">
                      {[
                        {
                          title: "Morning Routine",
                          icon: Sun,
                          tasks: morningRoutine,
                          color: "text-amber-600",
                          bg: "bg-[#2b2417]",
                        },
                        {
                          title: "Evening Routine",
                          icon: Moon,
                          tasks: eveningRoutine,
                          color: "text-indigo-600",
                          bg: "bg-indigo-50",
                        },
                      ].map((section) => (
                        <div key={section.title}>
                          <div className="mb-4 flex items-center gap-2">
                            <span className={`rounded-xl p-2 ${section.bg} ${section.color}`}>
                              <section.icon size={19} />
                            </span>
                            <h3 className="font-bold text-white">
                              {section.title}
                            </h3>
                          </div>

                          <div className="space-y-3">
                            {section.tasks.map((task) => {
                              const id = `${section.title === "Morning Routine" ? "Morning" : "Evening"}-${task.title}`;
                              const isDone = completed.includes(id);

                              return (
                                <button
                                  key={id}
                                  type="button"
                                  disabled={isSaving}
                                  onClick={() => toggleTask(id)}
                                  className={`flex w-full items-start gap-3 rounded-xl border p-4 text-left transition ${
                                    isDone
                                      ? "border-emerald-200 bg-[#A3FF12]/10"
                                      : "border-[#292929] hover:border-emerald-200"
                                  }`}
                                >
                                  {isDone ? (
                                    <CheckCircle2
                                      size={20}
                                      className="mt-0.5 shrink-0 text-[#A3FF12]"
                                    />
                                  ) : (
                                    <Circle
                                      size={20}
                                      className="mt-0.5 shrink-0 text-slate-300"
                                    />
                                  )}

                                  <div className="flex-1">
                                    <p className="text-sm font-semibold text-zinc-100">
                                      {task.title}
                                    </p>
                                    <p className="mt-1 text-xs leading-5 text-zinc-400">
                                      {task.description}
                                    </p>
                                    <p className="mt-2 flex items-center gap-1 text-xs text-zinc-500">
                                      <Clock size={13} />
                                      {task.time}
                                    </p>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>

                    {concernAdvice.length > 0 && (
                      <div className="mt-6 rounded-2xl bg-[#A3FF12]/10 p-5">
                        <h3 className="font-bold text-emerald-900">
                          Suggestions for your skin concerns
                        </h3>
                        <ul className="mt-3 space-y-3">
                          {concernAdvice.map((advice) => (
                            <li
                              key={advice}
                              className="flex gap-2 text-sm leading-6 text-emerald-900"
                            >
                              <CheckCircle2
                                size={16}
                                className="mt-1 shrink-0"
                              />
                              {advice}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </section>
            </div>
          </>
        )}

        <div className="mt-7 flex gap-3 rounded-2xl border border-blue-100 bg-blue-50 p-4">
          <Info size={20} className="mt-0.5 shrink-0 text-blue-600" />
          <p className="text-xs leading-5 text-blue-900">
            These are general skincare suggestions, not medical advice.
            Patch test new products and introduce one active ingredient at a
            time. Avoid retinoids during pregnancy and seek professional
            guidance for persistent, painful or severe skin problems.
          </p>
        </div>
      </div>
    </main>
  );
}


