
"use client";
import { apiFetch } from "@/lib/api";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarDays,
  Flame,
  Beef,
  Coffee,
  Sun,
  Moon,
  Apple,
  RefreshCw,
  Info,
} from "lucide-react";

type Meal = {
  name: string;
  quantity: string;
  calories: number;
  protein: number;
  alternatives: string[];
};

type DayPlan = {
  breakfast: Meal;
  lunch: Meal;
  snack: Meal;
  dinner: Meal;
};

const mealPlans: Record<string, DayPlan[]> = {
  Vegetarian: [
    {
      breakfast: { name: "Vegetable poha", quantity: "1 medium bowl (200 g)", calories: 280, protein: 7, alternatives: ["Vegetable upma", "Besan chilla"] },
      lunch: { name: "Dal, roti and salad", quantity: "1 bowl dal, 2 rotis, salad", calories: 480, protein: 19, alternatives: ["Rajma rice", "Chole with roti"] },
      snack: { name: "Roasted chana and fruit", quantity: "30 g chana + 1 fruit", calories: 180, protein: 7, alternatives: ["Curd and fruit", "Sprouts chaat"] },
      dinner: { name: "Paneer bhurji and roti", quantity: "100 g paneer + 2 rotis", calories: 450, protein: 25, alternatives: ["Tofu bhurji", "Soya curry and roti"] },
    },
    {
      breakfast: { name: "Oats with milk", quantity: "50 g oats + 200 ml milk", calories: 320, protein: 13, alternatives: ["Dalia with milk", "Besan chilla"] },
      lunch: { name: "Rajma rice and salad", quantity: "1 bowl rajma + 1 cup rice", calories: 490, protein: 17, alternatives: ["Chole rice", "Dal rice"] },
      snack: { name: "Buttermilk and makhana", quantity: "1 glass + 25 g makhana", calories: 160, protein: 6, alternatives: ["Roasted chana", "Fruit and curd"] },
      dinner: { name: "Tofu vegetable stir-fry", quantity: "150 g tofu + vegetables + roti", calories: 420, protein: 23, alternatives: ["Paneer tikka", "Soya curry"] },
    },
    {
      breakfast: { name: "Besan chilla", quantity: "2 medium + curd", calories: 300, protein: 15, alternatives: ["Moong dal chilla", "Vegetable uttapam"] },
      lunch: { name: "Chole and roti", quantity: "1 bowl chole + 2 rotis", calories: 470, protein: 17, alternatives: ["Rajma rice", "Dal and roti"] },
      snack: { name: "Sprouts chaat", quantity: "1 medium bowl", calories: 170, protein: 10, alternatives: ["Roasted chana", "Curd"] },
      dinner: { name: "Dal khichdi and curd", quantity: "1.5 bowls + curd", calories: 430, protein: 17, alternatives: ["Vegetable pulao and raita", "Dal rice"] },
    },
    {
      breakfast: { name: "Vegetable upma", quantity: "1 medium bowl", calories: 290, protein: 8, alternatives: ["Poha", "Oats"] },
      lunch: { name: "Soya curry and roti", quantity: "50 g dry soya + 2 rotis", calories: 480, protein: 29, alternatives: ["Paneer curry", "Dal and rice"] },
      snack: { name: "Fruit and curd", quantity: "1 fruit + 150 g curd", calories: 180, protein: 8, alternatives: ["Buttermilk and chana", "Makhana"] },
      dinner: { name: "Vegetable pulao and raita", quantity: "1.5 cups + 1 bowl raita", calories: 430, protein: 13, alternatives: ["Dal khichdi", "Tofu rice bowl"] },
    },
    {
      breakfast: { name: "Moong dal chilla", quantity: "2 medium", calories: 280, protein: 16, alternatives: ["Besan chilla", "Paneer sandwich"] },
      lunch: { name: "Dal rice and vegetables", quantity: "1 bowl dal + 1 cup rice", calories: 460, protein: 17, alternatives: ["Rajma rice", "Chole roti"] },
      snack: { name: "Roasted makhana", quantity: "30 g", calories: 130, protein: 4, alternatives: ["Roasted chana", "Fruit"] },
      dinner: { name: "Paneer tikka and roti", quantity: "100 g paneer + 2 rotis", calories: 460, protein: 26, alternatives: ["Tofu tikka", "Soya chunks"] },
    },
    {
      breakfast: { name: "Vegetable sandwich", quantity: "2 slices + paneer filling", calories: 310, protein: 14, alternatives: ["Besan chilla", "Oats"] },
      lunch: { name: "Kadhi rice and salad", quantity: "1 bowl kadhi + 1 cup rice", calories: 450, protein: 14, alternatives: ["Dal rice", "Rajma rice"] },
      snack: { name: "Banana and milk", quantity: "1 banana + 200 ml milk", calories: 220, protein: 8, alternatives: ["Fruit and curd", "Chana"] },
      dinner: { name: "Soya pulao and raita", quantity: "1 bowl + 1 bowl raita", calories: 450, protein: 25, alternatives: ["Paneer rice bowl", "Dal khichdi"] },
    },
    {
      breakfast: { name: "Dalia with milk", quantity: "1 medium bowl", calories: 300, protein: 12, alternatives: ["Oats", "Poha"] },
      lunch: { name: "Paneer curry and roti", quantity: "100 g paneer + 2 rotis", calories: 500, protein: 25, alternatives: ["Soya curry", "Dal and roti"] },
      snack: { name: "Sprouts and fruit", quantity: "1 bowl + 1 fruit", calories: 190, protein: 10, alternatives: ["Roasted chana", "Curd"] },
      dinner: { name: "Moong dal khichdi", quantity: "1.5 bowls + curd", calories: 420, protein: 17, alternatives: ["Vegetable pulao", "Dal rice"] },
    },
  ],
  "Non-vegetarian": [],
  Eggetarian: [],
  Vegan: [],
};

const nonVegAdditions = [
  ["Egg omelette and toast", "2 eggs + 2 slices", 320, 19],
  ["Chicken curry and roti", "120 g chicken + 2 rotis", 480, 35],
  ["Boiled eggs and fruit", "2 eggs + 1 fruit", 220, 13],
  ["Grilled chicken and rice", "120 g chicken + 1 cup rice", 460, 36],
];

const veganAdditions = [
  ["Tofu scramble and toast", "150 g tofu + 2 slices", 320, 20],
  ["Soya curry and rice", "50 g dry soya + 1 cup rice", 480, 30],
  ["Roasted chana and fruit", "30 g chana + 1 fruit", 180, 7],
  ["Tofu stir-fry and roti", "150 g tofu + 2 rotis", 420, 23],
];

const days = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

function makePlan(type: string): DayPlan[] {
  if (type === "Vegetarian") return mealPlans.Vegetarian;

  const base = mealPlans.Vegetarian;

  if (type === "Non-vegetarian" || type === "Eggetarian") {
    return base.map((day, index) => {
      const addition = nonVegAdditions[index % nonVegAdditions.length];

      const lunch =
        type === "Eggetarian" && index % 2 === 0
          ? day.lunch
          : {
              name: addition[0] as string,
              quantity: addition[1] as string,
              calories: addition[2] as number,
              protein: addition[3] as number,
              alternatives: ["Dal and roti", "Paneer curry and roti"],
            };

      return { ...day, lunch };
    });
  }

  return base.map((day, index) => {
    const addition = veganAdditions[index % veganAdditions.length];

    return {
      breakfast: {
        name: addition[0] as string,
        quantity: addition[1] as string,
        calories: addition[2] as number,
        protein: addition[3] as number,
        alternatives: ["Oats with soy milk", "Moong dal chilla"],
      },
      lunch: {
        name: addition[0] as string,
        quantity: addition[1] as string,
        calories: addition[2] as number,
        protein: addition[3] as number,
        alternatives: ["Soya curry and roti", "Chickpea rice bowl"],
      },
      snack: day.snack,
      dinner: {
        name: addition[0] as string,
        quantity: addition[1] as string,
        calories: addition[2] as number,
        protein: addition[3] as number,
        alternatives: ["Tofu curry", "Lentil bowl"],
      },
    };
  });
}

export default function DietPage() {
  const [dietType, setDietType] = useState("Vegetarian");
  const [selectedDay, setSelectedDay] = useState(0);
  const [profileName, setProfileName] = useState("");
  const [targetCalories, setTargetCalories] = useState<number | null>(null);
  const [alternatives, setAlternatives] = useState<Record<string, number>>({});
  const [savedWeekPlan, setSavedWeekPlan] = useState<DayPlan[] | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadDietData = async () => {
      try {
        const [profileResponse, analysisResponse, dietResponse] =
          await Promise.all([
            apiFetch("http://localhost:5000/api/profiles"),
            apiFetch("http://localhost:5000/api/body-analysis"),
            apiFetch("http://localhost:5000/api/diet"),
          ]);

        const profileData = await profileResponse.json();
        const analysisData = await analysisResponse.json();
        const dietData = await dietResponse.json();

        if (!profileResponse.ok || !profileData.success) {
          throw new Error("Unable to load profile");
        }

        if (!analysisResponse.ok || !analysisData.success) {
          throw new Error("Unable to load calorie targets");
        }

        const profile = profileData.profile;

        setProfileName(profile.name || "");

        const savedDiet = profile.diet_preference || "Vegetarian";
        const supportedDiets = [
          "Vegetarian",
          "Non-vegetarian",
          "Eggetarian",
          "Vegan",
        ];

        setDietType(
          supportedDiets.includes(savedDiet) ? savedDiet : "Vegetarian"
        );

        setTargetCalories(analysisData.analysis.dailyCalories);

        if (dietData.success && dietData.plan) {
          const storedPlan =
            typeof dietData.plan.plan === "string"
              ? JSON.parse(dietData.plan.plan)
              : dietData.plan.plan;

          if (Array.isArray(storedPlan.weekPlan)) {
            setSavedWeekPlan(storedPlan.weekPlan);
            setDietType(dietData.plan.diet_type);
            setSelectedDay(
              Math.min(
                Math.max(Number(storedPlan.selectedDay) || 0, 0),
                6
              )
            );
            setAlternatives(storedPlan.alternatives || {});
          }
        }
      } catch (error) {
        console.error("Diet Planner error:", error);
      } finally {
        setIsLoading(false);
      }
    };

    loadDietData();
  }, []);

  const plan = useMemo(
    () => savedWeekPlan || makePlan(dietType),
    [dietType, savedWeekPlan]
  );

  const today = plan[selectedDay] || plan[0];

  const meals = [
    { key: "breakfast", title: "Breakfast", icon: Coffee, meal: today.breakfast },
    { key: "lunch", title: "Lunch", icon: Sun, meal: today.lunch },
    { key: "snack", title: "Evening snack", icon: Apple, meal: today.snack },
    { key: "dinner", title: "Dinner", icon: Moon, meal: today.dinner },
  ];

  const totalCalories = meals.reduce(
    (sum, item) => sum + item.meal.calories,
    0
  );

  const totalProtein = meals.reduce(
    (sum, item) => sum + item.meal.protein,
    0
  );

  function changeAlternative(key: string, meal: Meal) {
    setAlternatives((previous) => ({
      ...previous,
      [key]: ((previous[key] || 0) + 1) % (meal.alternatives.length + 1),
    }));
    setSaveMessage("");
  }

  async function saveDietPlan() {
    setIsSaving(true);
    setSaveMessage("");

    try {
      const response = await apiFetch("http://localhost:5000/api/diet", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          dietType,
          targetCalories,
          plan: {
            weekPlan: plan,
            selectedDay,
            alternatives,
          },
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to save diet plan");
      }

      setSavedWeekPlan(plan);
      setSaveMessage("Diet plan saved successfully!");
    } catch (error) {
      console.error("Save diet plan error:", error);
      setSaveMessage("Unable to save diet plan. Please try again.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#090909] px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-6xl">
        <Link
          href="/"
          className="mb-7 inline-flex items-center gap-2 text-sm font-medium text-zinc-400 hover:text-[#A3FF12]"
        >
          <ArrowLeft size={17} /> Back to dashboard
        </Link>

        <section className="mb-8">
          <p className="text-sm font-semibold text-[#A3FF12]">
            EAT WELL, FEEL WELL
          </p>
          <h1 className="mt-2 text-3xl font-bold text-white">
            Diet Planner
          </h1>
          <p className="mt-2 text-sm text-zinc-400">
            {profileName
              ? `A meal plan for ${profileName}`
              : "Your weekly meal planner"}
          </p>
        </section>

        {isLoading ? (
          <div className="rounded-2xl border border-[#292929] bg-[#141414] p-8 text-center text-zinc-400">
            Loading your diet plan...
          </div>
        ) : (
          <>
            <section className="mb-6 rounded-3xl bg-[#153f32] p-6 text-white sm:p-8">
              <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                <div>
                  <p className="text-sm text-emerald-100">
                    YOUR DAILY NUTRITION SNAPSHOT
                  </p>
                  <h2 className="mt-2 text-3xl font-bold">
                    {totalCalories}{" "}
                    <span className="text-base font-medium text-emerald-100">
                      kcal
                    </span>
                  </h2>
                  <p className="mt-1 text-sm text-emerald-100">
                    Approximate calories in the selected day&apos;s sample meals
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-[#141414]/10 p-4">
                    <Beef size={20} />
                    <p className="mt-3 text-2xl font-bold">{totalProtein}g</p>
                    <p className="text-xs text-emerald-100">Protein</p>
                  </div>

                  <div className="rounded-2xl bg-[#141414]/10 p-4">
                    <Flame size={20} />
                    <p className="mt-3 text-2xl font-bold">
                      {targetCalories ?? "--"}
                    </p>
                    <p className="text-xs text-emerald-100">
                      Estimated calorie goal
                    </p>
                  </div>
                </div>
              </div>
            </section>

            <section className="mb-6 rounded-2xl border border-[#292929] bg-[#141414] p-5">
              <label className="mb-3 block text-sm font-semibold text-zinc-100">
                Choose your food preference
              </label>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  "Vegetarian",
                  "Non-vegetarian",
                  "Eggetarian",
                  "Vegan",
                ].map((type) => (
                  <button
                    key={type}
                    onClick={() => {
                      setDietType(type);
                      setSavedWeekPlan(null);
                      setAlternatives({});
                      setSaveMessage("");
                    }}
                    className={`rounded-xl border px-3 py-3 text-sm font-semibold transition ${
                      dietType === type
                        ? "border-emerald-500 bg-[#A3FF12]/10 text-[#A3FF12]"
                        : "border-[#292929] text-zinc-400 hover:border-emerald-300"
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </section>

            <section className="mb-6">
              <div className="mb-4 flex items-center gap-2">
                <CalendarDays className="text-[#A3FF12]" size={20} />
                <h2 className="font-bold text-white">
                  Your 7-day meal schedule
                </h2>
              </div>

              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-zinc-400">
                  Save your weekly meal plan for later.
                </p>

                <button
                  onClick={saveDietPlan}
                  disabled={isSaving || targetCalories === null}
                  className="rounded-xl bg-[#A3FF12] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#A3FF12] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isSaving ? "Saving..." : "Save Diet Plan"}
                </button>
              </div>

              {saveMessage && (
                <p className="mb-3 text-sm font-medium text-[#A3FF12]">
                  {saveMessage}
                </p>
              )}

              <div className="flex gap-2 overflow-x-auto pb-3">
                {days.map((day, index) => (
                  <button
                    key={day}
                    onClick={() => {
                      setSelectedDay(index);
                      setAlternatives({});
                      setSaveMessage("");
                    }}
                    className={`min-w-[90px] rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                      selectedDay === index
                        ? "border-emerald-600 bg-[#A3FF12] text-white"
                        : "border-[#292929] bg-[#141414] text-zinc-400 hover:border-emerald-300"
                    }`}
                  >
                    {day}
                  </button>
                ))}
              </div>
            </section>

            <section className="grid gap-4 md:grid-cols-2">
              {meals.map(({ key, title, icon: Icon, meal }) => {
                const alternativeIndex = alternatives[key] || 0;
                const showingAlternative = alternativeIndex > 0;

                const mealName = showingAlternative
                  ? meal.alternatives[alternativeIndex - 1]
                  : meal.name;

                return (
                  <article
                    key={`${selectedDay}-${key}`}
                    className="rounded-2xl border border-[#292929] bg-[#141414] p-5 sm:p-6"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="rounded-xl bg-[#A3FF12]/10 p-3 text-[#A3FF12]">
                          <Icon size={21} />
                        </div>

                        <div>
                          <h3 className="font-bold text-white">
                            {title}
                          </h3>
                          <p className="text-xs text-zinc-500">
                            {days[selectedDay]}
                          </p>
                        </div>
                      </div>

                      <span className="rounded-lg bg-[#292016] px-3 py-1.5 text-xs font-semibold text-orange-700">
                        {meal.calories} kcal
                      </span>
                    </div>

                    <h4 className="mt-5 text-lg font-bold text-zinc-100">
                      {mealName}
                    </h4>

                    <p className="mt-1 text-sm text-zinc-400">
                      Suggested quantity: {meal.quantity}
                    </p>

                    <div className="mt-4 flex items-center justify-between border-t border-[#292929] pt-4">
                      <span className="text-sm text-zinc-400">
                        Protein:{" "}
                        <strong className="text-zinc-100">
                          {meal.protein} g
                        </strong>
                      </span>

                      <button
                        onClick={() => changeAlternative(key, meal)}
                        className="flex items-center gap-1.5 text-xs font-semibold text-[#A3FF12] hover:text-emerald-900"
                      >
                        <RefreshCw size={14} />
                        Alternative
                      </button>
                    </div>
                  </article>
                );
              })}
            </section>

            <section className="mt-6 rounded-2xl border border-[#A3FF12]/30 bg-[#A3FF12]/10 p-5">
              <div className="flex items-start gap-3">
                <Info
                  className="mt-0.5 shrink-0 text-[#A3FF12]"
                  size={19}
                />
                <div>
                  <h3 className="text-sm font-bold text-emerald-900">
                    Nutrition information
                  </h3>
                  <p className="mt-1 text-xs leading-6 text-[#A3FF12]">
                    Meal calories and protein are approximate examples and vary
                    with ingredients, cooking oil, recipe and portion size.
                    This is a starter meal library, not a clinically
                    personalized diet. Adjust portions with a qualified
                    dietitian when needed. Add allergies and dietary
                    restrictions before following a plan.
                  </p>
                </div>
              </div>
            </section>
          </>
        )}
      </div>
    </main>
  );
}


