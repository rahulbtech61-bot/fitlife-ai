
"use client";
import { apiFetch } from "@/lib/api";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Sparkles,
  Droplets,
  Wind,
  CheckCircle2,
  Circle,
  Info,
  Scissors,
  CalendarDays,
  Heart,
  ShieldCheck,
  Activity,
  Clock,
  Utensils,
  Leaf,
  FlaskConical,
  Sun,
  Moon,
  Droplet,
  ChevronRight,
} from "lucide-react";

const API = "http://localhost:5000/api/haircare";

const hairTypes = ["Straight", "Wavy", "Curly", "Coily"];
const scalpTypes = ["Normal", "Oily", "Dry", "Sensitive"];

const concerns = [
  "Hair fall",
  "Dandruff",
  "Frizz",
  "Hair breakage",
  "Dry hair",
  "Lack of volume",
];

type Task = {
  title: string;
  description: string;
  frequency: string;
};

type Recommendation = {
  name: string;
  category: string;
  purpose: string;
  howToUse: string;
  frequency: string;
  note: string;
};

type HairPlanResponse = {
  success: boolean;
  plan: {
    hair_type: string;
    scalp_type: string;
    concerns: string[] | string;
    wash_frequency: string;
    heat_styling: string;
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

export default function HairCarePage() {
  const [hairType, setHairType] = useState("Straight");
  const [scalpType, setScalpType] = useState("Normal");
  const [selectedConcerns, setSelectedConcerns] = useState<string[]>([]);
  const [washFrequency, setWashFrequency] = useState("2-3 times a week");
  const [heatStyling, setHeatStyling] = useState("Sometimes");
  const [showRoutine, setShowRoutine] = useState(false);
  const [completed, setCompleted] = useState<string[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [activeTab, setActiveTab] = useState("Overview");

  useEffect(() => {
    async function loadPlan() {
      try {
        const response = await apiFetch(API);
        const data: HairPlanResponse = await response.json();

        if (!response.ok) {
          throw new Error("Unable to load hair care plan");
        }

        if (data.plan) {
          setHairType(data.plan.hair_type || "Straight");
          setScalpType(data.plan.scalp_type || "Normal");
          setSelectedConcerns(parseArray(data.plan.concerns));
          setWashFrequency(
            data.plan.wash_frequency || "2-3 times a week"
          );
          setHeatStyling(data.plan.heat_styling || "Sometimes");
          setCompleted(parseArray(data.plan.completed_tasks));
          setShowRoutine(
            data.plan.routine_visible === true ||
              Number(data.plan.routine_visible) === 1
          );
        }
      } catch (error) {
        console.error(error);
        setMessage("Unable to load saved plan. Check your backend.");
      } finally {
        setIsLoading(false);
      }
    }

    loadPlan();
  }, []);

  function toggleConcern(value: string) {
    setSelectedConcerns((current) =>
      current.includes(value)
        ? current.filter((item) => item !== value)
        : [...current, value]
    );
  }

  const shampoo =
    scalpType === "Oily"
      ? {
          name: "Gentle oil-control shampoo",
          purpose: "Cleans excess scalp oil without aggressive scrubbing.",
          how: "Massage gently into the scalp and rinse thoroughly.",
          frequency: washFrequency,
          note: "Choose a mild formula. You do not need a harsh clarifying shampoo every wash.",
        }
      : scalpType === "Dry"
      ? {
          name: "Gentle moisturizing shampoo",
          purpose: "Cleans the scalp while helping avoid excessive dryness.",
          how: "Apply to the scalp, massage gently and rinse.",
          frequency: washFrequency,
          note: "Avoid very hot water and overly harsh cleansing.",
        }
      : scalpType === "Sensitive"
      ? {
          name: "Fragrance-free gentle shampoo",
          purpose: "A simple cleansing option for a scalp that reacts easily.",
          how: "Patch test new products and stop if irritation occurs.",
          frequency: washFrequency,
          note: "Persistent itching, redness or irritation needs professional assessment.",
        }
      : {
          name: "Balanced gentle shampoo",
          purpose: "Removes everyday oil and buildup from the scalp.",
          how: "Massage into the scalp with fingertips and rinse well.",
          frequency: washFrequency,
          note: "Choose a formula that leaves your scalp comfortable.",
        };

  const conditioner =
    hairType === "Curly" || hairType === "Coily"
      ? {
          name: "Rich moisturizing conditioner",
          purpose: "Helps reduce friction, dryness and tangling.",
          how: "Apply mainly to mid-lengths and ends, then rinse as directed.",
          frequency: "After shampooing",
          note: "A richer formula may suit hair that feels dry or tangles easily.",
        }
      : hairType === "Straight"
      ? {
          name: "Lightweight conditioner",
          purpose: "Helps smooth hair without making it feel too heavy.",
          how: "Apply a small amount to lengths and ends.",
          frequency: "After shampooing",
          note: "Avoid applying too much directly to roots if your hair gets oily.",
        }
      : {
          name: "Everyday balancing conditioner",
          purpose: "Helps improve softness and manageability.",
          how: "Apply to mid-lengths and ends after shampooing.",
          frequency: "After shampooing",
          note: "Adjust quantity according to how your hair feels.",
        };

  const needsExtraMoisture =
    selectedConcerns.includes("Dry hair") ||
    selectedConcerns.includes("Frizz") ||
    selectedConcerns.includes("Hair breakage") ||
    hairType === "Curly" ||
    hairType === "Coily";

  const hairMask: Recommendation = {
    name: needsExtraMoisture
      ? "Moisturizing hair mask"
      : "Light conditioning hair mask",
    category: "WEEKLY CARE",
    purpose: needsExtraMoisture
      ? "Provides extra conditioning for hair that feels dry, rough or difficult to manage."
      : "Adds occasional conditioning when your hair feels dull or dry.",
    howToUse:
      "Apply to clean, damp mid-lengths and ends. Leave on only for the time stated on the product label, then rinse.",
    frequency: "Start once weekly or as directed by the product",
    note: "A hair mask conditions hair; it does not treat the medical causes of hair loss.",
  };

  const serum: Recommendation = {
    name: selectedConcerns.includes("Frizz")
      ? "Smoothing hair serum"
      : selectedConcerns.includes("Dry hair") ||
        selectedConcerns.includes("Hair breakage")
      ? "Leave-in conditioning serum"
      : "Lightweight hair serum",
    category: "HAIR PROTECTION",
    purpose: selectedConcerns.includes("Frizz")
      ? "Can help smooth the hair surface and manage frizz."
      : "Can improve surface softness and reduce friction during styling.",
    howToUse:
      "Use a small amount on the mid-lengths and ends. Follow the product directions and keep away from eyes.",
    frequency: "As needed after washing or during styling",
    note: "Serum is a cosmetic hair product. It is not a treatment for hair loss.",
  };

  const hairOil: Recommendation = {
    name: "Optional pre-wash hair oil",
    category: "OPTIONAL CARE",
    purpose:
      "May help lubricate hair lengths and reduce friction during washing.",
    howToUse:
      "Try a small amount on hair lengths before washing. Avoid any oil that irritates your scalp.",
    frequency: "Optional, before selected wash days",
    note:
      "Skip scalp oiling if it worsens itching, dandruff or irritation.",
  };

  const products: Recommendation[] = [
    {
      name: shampoo.name,
      category: "CLEANSING",
      purpose: shampoo.purpose,
      howToUse: shampoo.how,
      frequency: shampoo.frequency,
      note: shampoo.note,
    },
    {
      name: conditioner.name,
      category: "CONDITIONING",
      purpose: conditioner.purpose,
      howToUse: conditioner.how,
      frequency: conditioner.frequency,
      note: conditioner.note,
    },
    hairMask,
    serum,
    hairOil,
  ];

  const foodGroups = [
    {
      title: "Protein-rich foods",
      foods: "Eggs, fish, chicken, paneer, tofu, soya chunks, dal and beans",
      purpose:
        "Protein provides amino acids used by the body to build hair structure.",
      icon: Utensils,
    },
    {
      title: "Iron-containing foods",
      foods: "Lentils, chickpeas, beans, spinach, meat and fortified cereals",
      purpose:
        "Iron is an essential nutrient. Low iron can contribute to hair shedding in some people.",
      icon: Leaf,
    },
    {
      title: "Healthy fats",
      foods: "Walnuts, flaxseeds, chia seeds and oily fish",
      purpose:
        "Provide essential fats as part of a balanced eating pattern.",
      icon: Heart,
    },
    {
      title: "Colourful fruits and vegetables",
      foods: "Amla, guava, oranges, carrots, tomatoes and leafy greens",
      purpose:
        "Provide a variety of vitamins, minerals and antioxidants.",
      icon: Sparkles,
    },
  ];

  const routine: Task[] = [
    {
      title: "Gentle Scalp Cleansing",
      description: `Use your selected gentle shampoo. Your current wash preference is ${washFrequency}.`,
      frequency: washFrequency,
    },
    {
      title: "Condition Hair Lengths",
      description:
        "Apply conditioner mainly to mid-lengths and ends after shampooing.",
      frequency: "After shampooing",
    },
    {
      title: "Gentle Drying",
      description:
        "Pat hair with a soft towel. Avoid vigorous rubbing and unnecessary heat.",
      frequency: "After washing",
    },
    {
      title: "Serum or Leave-in Care",
      description:
        "Use a small amount of suitable serum on hair lengths if needed.",
      frequency: "As needed",
    },
    {
      title: "Gentle Detangling",
      description:
        "Start from hair ends and work upwards. Avoid pulling or rough brushing.",
      frequency: "As needed",
    },
    {
      title: "Weekly Hair Mask",
      description:
        "Use your selected conditioning mask according to the product label.",
      frequency: "Weekly or as directed",
    },
    {
      title: "Scalp Check",
      description:
        "Notice changes in oiliness, itching, flaking or irritation.",
      frequency: "Weekly",
    },
    {
      title: "Review Heat Styling",
      description:
        "Reduce unnecessary heat. Use a suitable heat protectant when styling.",
      frequency: "Whenever heat styling",
    },
  ];

  const totalTasks = routine.length;
  const progress = Math.round(
    (completed.length / totalTasks) * 100
  );

  const suggestions: string[] = [];

  if (selectedConcerns.includes("Hair fall")) {
    suggestions.push(
      "Persistent or sudden hair shedding can have several causes. Consider seeing a dermatologist rather than relying only on shampoos or oils."
    );
  }

  if (selectedConcerns.includes("Dandruff")) {
    suggestions.push(
      "For persistent flakes, ask a pharmacist or dermatologist about an appropriate anti-dandruff shampoo and follow its label directions."
    );
  }

  if (selectedConcerns.includes("Hair breakage")) {
    suggestions.push(
      "Avoid frequent high-heat styling, tight hairstyles and rough handling of wet hair."
    );
  }

  if (selectedConcerns.includes("Dry hair")) {
    suggestions.push(
      "A suitable conditioner and occasional conditioning mask may help improve softness."
    );
  }

  if (scalpType === "Sensitive") {
    suggestions.push(
      "Prefer gentle products and introduce one new product at a time. Stop if irritation occurs."
    );
  }

  async function saveHairPlan(
    overrides?: {
      nextCompleted?: string[];
      nextRoutineVisible?: boolean;
    }
  ) {
    setIsSaving(true);
    setMessage("");

    const payload = {
      hairType,
      scalpType,
      concerns: selectedConcerns,
      washFrequency,
      heatStyling,
      completed: overrides?.nextCompleted ?? completed,
      routineVisible:
        overrides?.nextRoutineVisible ?? showRoutine,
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
        throw new Error(data.message || "Unable to save hair care plan");
      }

      setMessage("Hair care plan saved successfully!");
    } catch (error) {
      console.error(error);
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to save hair care plan"
      );
    } finally {
      setIsSaving(false);
    }
  }

  function generateRoutine() {
    const nextCompleted: string[] = [];

    setShowRoutine(true);
    setCompleted(nextCompleted);
    setActiveTab("Routine");

    saveHairPlan({
      nextCompleted,
      nextRoutineVisible: true,
    });
  }

  function toggleTask(title: string) {
    const nextCompleted = completed.includes(title)
      ? completed.filter((item) => item !== title)
      : [...completed, title];

    setCompleted(nextCompleted);

    saveHairPlan({
      nextCompleted,
      nextRoutineVisible: true,
    });
  }

  const tabs = ["Overview", "Hair Food", "Products", "Routine"];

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
              Hair Care & Nutrition
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">
              Explore personalized hair products, food suggestions and daily care routines.
            </p>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-[#A3FF12]/30 bg-[#141414] px-4 py-3 shadow-sm">
            <div className="rounded-xl bg-[#A3FF12]/10 p-2.5 text-[#A3FF12]">
              <Scissors size={21} />
            </div>
            <div>
              <p className="font-bold text-white">{hairType}</p>
              <p className="text-xs text-zinc-400">Hair profile</p>
            </div>
          </div>
        </div>

        {isLoading ? (
          <div className="rounded-3xl border border-[#292929] bg-[#141414] p-10 text-center text-sm text-zinc-400 shadow-sm">
            Loading your hair care plan...
          </div>
        ) : (
          <>
            <div className="mb-6 grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-[#292929] bg-[#141414] p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-zinc-400">Hair type</p>
                  <Scissors size={21} className="text-[#A3FF12]" />
                </div>
                <p className="mt-3 text-2xl font-bold text-white">{hairType}</p>
                <p className="mt-1 text-xs text-zinc-500">Your hair profile</p>
              </div>

              <div className="rounded-2xl border border-[#292929] bg-[#141414] p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-zinc-400">Scalp type</p>
                  <Droplets size={21} className="text-sky-600" />
                </div>
                <p className="mt-3 text-2xl font-bold text-white">{scalpType}</p>
                <p className="mt-1 text-xs text-zinc-500">Your scalp profile</p>
              </div>

              <div className="rounded-2xl border border-[#292929] bg-[#141414] p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-zinc-400">Routine progress</p>
                  <Activity size={21} className="text-[#A3FF12]" />
                </div>
                <p className="mt-3 text-2xl font-bold text-white">
                  {showRoutine ? `${progress}%` : "Not started"}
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
                      Your Hair Profile
                    </h2>
                    <p className="mt-1 text-xs text-zinc-400">
                      Personalize your recommendations.
                    </p>
                  </div>
                </div>

                <div className="mt-6">
                  <label className="mb-3 block text-sm font-semibold text-zinc-100">
                    1. Hair type
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    {hairTypes.map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setHairType(type)}
                        className={`rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                          hairType === type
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
                    2. Scalp type
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    {scalpTypes.map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setScalpType(type)}
                        className={`rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                          scalpType === type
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
                  <label className="mb-2 block text-sm font-semibold text-zinc-100">
                    3. Hair concerns
                  </label>
                  <p className="mb-3 text-xs text-zinc-500">
                    Select all that apply.
                  </p>

                  <div className="grid grid-cols-2 gap-3">
                    {concerns.map((concern) => {
                      const active = selectedConcerns.includes(concern);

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
                    4. Hair wash frequency
                  </label>
                  <select
                    value={washFrequency}
                    onChange={(event) => setWashFrequency(event.target.value)}
                    className="w-full rounded-xl border border-[#292929] bg-[#141414] px-4 py-3 text-sm outline-none focus:border-emerald-500"
                  >
                    <option>Daily</option>
                    <option>2-3 times a week</option>
                    <option>Once a week</option>
                    <option>When needed</option>
                  </select>
                </div>

                <div className="mt-6">
                  <label className="mb-3 block text-sm font-semibold text-zinc-100">
                    5. Heat styling frequency
                  </label>
                  <select
                    value={heatStyling}
                    onChange={(event) => setHeatStyling(event.target.value)}
                    className="w-full rounded-xl border border-[#292929] bg-[#141414] px-4 py-3 text-sm outline-none focus:border-emerald-500"
                  >
                    <option>Never</option>
                    <option>Sometimes</option>
                    <option>Frequently</option>
                  </select>
                </div>

                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => saveHairPlan()}
                  className="mt-7 w-full rounded-xl border border-emerald-200 bg-[#141414] px-5 py-3 text-sm font-semibold text-[#A3FF12] transition hover:bg-[#A3FF12]/10 disabled:opacity-60"
                >
                  {isSaving ? "Saving..." : "Save Hair Profile"}
                </button>

                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => {
                    setShowRoutine(true);
                    setCompleted([]);
                    setActiveTab("Routine");
                    saveHairPlan({
                      nextCompleted: [],
                      nextRoutineVisible: true,
                    });
                  }}
                  className="mt-3 w-full rounded-xl bg-[#A3FF12] px-5 py-4 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800 disabled:opacity-60"
                >
                  Generate My Hair Routine
                </button>

                {message && (
                  <p
                    className={`mt-3 text-center text-sm ${
                      message.toLowerCase().includes("success")
                        ? "text-[#A3FF12]"
                        : "text-red-600"
                    }`}
                  >
                    {message}
                  </p>
                )}
              </section>

              {/* Recommendations */}
              <section className="min-w-0">
                <div className="overflow-hidden rounded-3xl bg-[#153f32] p-6 text-white shadow-sm sm:p-7">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold tracking-wider text-emerald-200">
                        PERSONALIZED FOR YOU
                      </p>
                      <h2 className="mt-2 text-2xl font-bold">
                        Your Hair Care Guide
                      </h2>
                      <p className="mt-2 text-sm leading-6 text-emerald-100">
                        Recommendations based on {hairType.toLowerCase()} hair and{" "}
                        {scalpType.toLowerCase()} scalp.
                      </p>
                    </div>
                    <div className="rounded-2xl bg-[#141414]/10 p-3">
                      <Sparkles size={27} />
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap gap-2">
                    {selectedConcerns.length ? (
                      selectedConcerns.map((item) => (
                        <span
                          key={item}
                          className="rounded-full bg-[#141414]/10 px-3 py-1.5 text-xs"
                        >
                          {item}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-emerald-100">
                        Select concerns to personalize your guide
                      </span>
                    )}
                  </div>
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

                {activeTab === "Overview" && (
                  <div className="mt-5 space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      {[
                        {
                          title: "Hair Food",
                          text: "Protein, iron-rich foods and healthy fats.",
                          icon: Utensils,
                          tab: "Hair Food",
                          bg: "bg-[#292016]",
                          color: "text-orange-600",
                        },
                        {
                          title: "Hair Products",
                          text: "Shampoo, conditioner, mask and serum.",
                          icon: FlaskConical,
                          tab: "Products",
                          bg: "bg-[#17232b]",
                          color: "text-sky-600",
                        },
                        {
                          title: "Daily Care",
                          text: "Gentle cleansing, conditioning and protection.",
                          icon: Sun,
                          tab: "Routine",
                          bg: "bg-[#2b2417]",
                          color: "text-amber-600",
                        },
                        {
                          title: "Weekly Care",
                          text: "Hair mask, scalp check and gentle detangling.",
                          icon: CalendarDays,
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
                            {item.text}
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
                        <h3 className="font-bold">Your current product plan</h3>
                      </div>
                      <p className="mt-3 text-sm text-emerald-900">
                        {shampoo.name}, {conditioner.name.toLowerCase()},
                        {" "}{hairMask.name.toLowerCase()} and {serum.name.toLowerCase()}.
                      </p>
                      <button
                        onClick={() => setActiveTab("Products")}
                        className="mt-4 rounded-xl bg-[#A3FF12] px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-800"
                      >
                        View product guidance
                      </button>
                    </div>
                  </div>
                )}

                {activeTab === "Hair Food" && (
                  <div className="mt-5 space-y-4">
                    <div className="rounded-2xl border border-[#A3FF12]/30 bg-[#A3FF12]/10 p-5">
                      <div className="flex items-center gap-2 text-[#A3FF12]">
                        <Utensils size={21} />
                        <h3 className="font-bold">Hair Nutrition Guide</h3>
                      </div>
                      <p className="mt-2 text-sm leading-6 text-emerald-900">
                        A balanced diet with enough calories, protein and a variety of nutrients supports normal hair health. No single food guarantees hair growth.
                      </p>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      {foodGroups.map((food) => (
                        <article
                          key={food.title}
                          className="rounded-2xl border border-[#292929] bg-[#141414] p-5 shadow-sm"
                        >
                          <div className="mb-4 inline-flex rounded-xl bg-[#A3FF12]/10 p-3 text-[#A3FF12]">
                            <food.icon size={22} />
                          </div>
                          <h3 className="font-bold text-white">
                            {food.title}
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
                        Avoid starting iron, biotin or other supplements just for hair without checking whether you need them. A clinician can assess possible deficiencies when appropriate.
                      </p>
                    </div>
                  </div>
                )}

                {activeTab === "Products" && (
                  <div className="mt-5 space-y-4">
                    {products.map((product, index) => {
                      const icons = [
                        Droplets,
                        ShieldCheck,
                        Heart,
                        FlaskConical,
                        Sparkles,
                      ];
                      const ProductIcon = icons[index];

                      return (
                        <article
                          key={product.name}
                          className="rounded-2xl border border-[#292929] bg-[#141414] p-5 shadow-sm"
                        >
                          <div className="flex items-start gap-4">
                            <div className="rounded-xl bg-[#A3FF12]/10 p-3 text-[#A3FF12]">
                              <ProductIcon size={22} />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-[10px] font-bold tracking-wider text-[#A3FF12]">
                                {product.category}
                              </p>
                              <h3 className="mt-1 font-bold text-white">
                                {product.name}
                              </h3>
                              <p className="mt-2 text-sm leading-6 text-zinc-400">
                                {product.purpose}
                              </p>
                            </div>
                          </div>

                          <div className="mt-4 grid gap-3 sm:grid-cols-2">
                            <div className="rounded-xl bg-[#1c1c1c] p-3">
                              <p className="text-xs font-bold text-zinc-200">
                                How to use
                              </p>
                              <p className="mt-2 text-xs leading-5 text-zinc-400">
                                {product.howToUse}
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

                          <p className="mt-3 flex gap-2 text-xs leading-5 text-amber-800">
                            <Info size={15} className="mt-0.5 shrink-0" />
                            {product.note}
                          </p>
                        </article>
                      );
                    })}

                    <div className="rounded-2xl border border-sky-100 bg-[#17232b] p-5">
                      <h3 className="font-bold text-sky-900">
                        Product selection tip
                      </h3>
                      <p className="mt-2 text-sm leading-6 text-sky-900">
                        These are product categories and usage suggestions, not specific brand endorsements. Read labels, introduce one new product at a time and stop if irritation occurs.
                      </p>
                    </div>
                  </div>
                )}

                {activeTab === "Routine" && (
                  <div className="mt-5 rounded-2xl border border-[#292929] bg-[#141414] p-5 shadow-sm sm:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="text-lg font-bold text-white">
                          Your Hair Care Checklist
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

                    <div className="mt-6 space-y-3">
                      {routine.map((task) => {
                        const isDone = completed.includes(task.title);

                        return (
                          <button
                            key={task.title}
                            type="button"
                            disabled={isSaving}
                            onClick={() => toggleTask(task.title)}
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
                              <p className="mt-2 text-xs text-[#A3FF12]">
                                {task.frequency}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {suggestions.length > 0 && (
                      <div className="mt-6 rounded-2xl bg-[#A3FF12]/10 p-5">
                        <h3 className="font-bold text-emerald-900">
                          Suggestions for your concerns
                        </h3>
                        <ul className="mt-3 space-y-3">
                          {suggestions.map((suggestion) => (
                            <li
                              key={suggestion}
                              className="flex gap-2 text-sm leading-6 text-emerald-900"
                            >
                              <CheckCircle2
                                size={16}
                                className="mt-1 shrink-0"
                              />
                              {suggestion}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {heatStyling === "Frequently" && (
                      <div className="mt-5 rounded-xl bg-[#2b2417] p-4 text-sm leading-6 text-amber-900">
                        You selected frequent heat styling. Reduce unnecessary heat and use a suitable heat protectant according to its label.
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
            This planner provides general hair-care and nutrition information, not a medical diagnosis. Persistent hair loss, scalp pain, severe itching or ongoing dandruff should be assessed by a qualified dermatologist.
          </p>
        </div>
      </div>
    </main>
  );
}


