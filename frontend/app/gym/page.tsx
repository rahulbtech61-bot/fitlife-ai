"use client";
import { apiFetch } from "@/lib/api";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Bell,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Dumbbell,
  Flame,
  Home,
  LayoutDashboard,
  Search,
  Settings,
  Sparkles,
  Target,
  Trash2,
  TrendingUp,
  UserRound,
  Utensils,
} from "lucide-react";

const API = "http://localhost:5000/api/workouts";
const EXERCISE_IMAGES: Record<string, string> = {
  "Push-ups": "/images/gym/push-ups.png",
  "Dumbbell Bench Press": "/images/gym/dumbbell-bench-press.png",
  "Incline Push-ups": "/images/gym/incline-push-ups.png",
  "Cable Fly": "/images/gym/cable-fly.png",
  "Chest Press Machine": "/images/gym/chest-press-machine.png",
  "Dumbbell Fly": "/images/gym/dumbbell-fly.png",
};

type ExerciseImageRecord = {
  name: string;
  images?: string[];
  primaryMuscles?: string[];
  secondaryMuscles?: string[];
  equipment?: string | null;
};

const EXERCISE_DATABASE_URL =
  "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json";
const EXERCISE_IMAGE_BASE =
  "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/";

const MUSCLE_DATABASE_ALIASES: Record<string, string[]> = {
  Chest: ["chest"],
  Shoulders: ["shoulders"],
  Biceps: ["biceps"],
  Forearms: ["forearms"],
  Abs: ["abdominals"],
  Obliques: ["abdominals"],
  Quadriceps: ["quadriceps"],
  Quads: ["quadriceps"],
  Calves: ["calves"],
  Traps: ["traps"],
  "Rear Delts": ["shoulders"],
  Triceps: ["triceps"],
  Lats: ["lats"],
  "Lower Back": ["lower back"],
  Glutes: ["glutes"],
  Hamstrings: ["hamstrings"],
};

function normalizeExerciseName(value: string): string {
  return value
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function getExerciseTokens(value: string): string[] {
  return normalizeExerciseName(value)
    .split(" ")
    .filter((word) => word.length > 2)
    .map((word) => {
      if (word.endsWith("ies") && word.length > 4) {
        return `${word.slice(0, -3)}y`;
      }
      if (word.endsWith("s") && !word.endsWith("ss") && word.length > 4) {
        return word.slice(0, -1);
      }
      return word;
    });
}

function buildExerciseImageMap(
  database: ExerciseImageRecord[],
  exercises: Exercise[]
): Record<string, string> {
  const usableRecords = database.filter(
    (item) => Array.isArray(item.images) && item.images.length > 0
  );
  const result: Record<string, string> = {};
  const fallbackIndexes: Record<string, number> = {};

  for (const exercise of exercises) {
    const lookupKey = `${exercise.muscle}::${exercise.name}`;

    if (EXERCISE_IMAGES[exercise.name]) {
      result[lookupKey] = EXERCISE_IMAGES[exercise.name];
      continue;
    }

    const aliases = MUSCLE_DATABASE_ALIASES[exercise.muscle] || [];
    const sameMuscleRecords = usableRecords.filter((item) => {
      const musclesForRecord = [
        ...(item.primaryMuscles || []),
        ...(item.secondaryMuscles || []),
      ].map(normalizeExerciseName);
      return aliases.some((alias) =>
        musclesForRecord.includes(normalizeExerciseName(alias))
      );
    });

    const candidates = sameMuscleRecords.length
      ? sameMuscleRecords
      : usableRecords;

    const requestedName = normalizeExerciseName(exercise.name);
    const exactMatch = candidates.find(
      (item) => normalizeExerciseName(item.name) === requestedName
    );

    let bestMatch = exactMatch;
    let bestScore = -1;

    if (!bestMatch) {
      const requestedTokens = new Set(getExerciseTokens(exercise.name));

      for (const candidate of candidates) {
        const candidateTokens = getExerciseTokens(candidate.name);
        const sharedTokens = candidateTokens.filter((token) =>
          requestedTokens.has(token)
        ).length;
        const primaryMuscleMatch = (candidate.primaryMuscles || []).some(
          (muscle) => aliases.includes(normalizeExerciseName(muscle))
        );
        const equipmentText = (candidate.equipment || "").toLowerCase();
        const equipmentMatch =
          (exercise.equipment === "Weights" &&
            /dumbbell|barbell|weight|kettlebell/.test(equipmentText)) ||
          (exercise.equipment === "Gym machine" &&
            /machine|cable/.test(equipmentText));

        const score =
          sharedTokens * 20 +
          (primaryMuscleMatch ? 12 : 0) +
          (equipmentMatch ? 4 : 0);

        if (score > bestScore) {
          bestScore = score;
          bestMatch = candidate;
        }
      }
    }

    // Rotate through same-muscle photos when there is no meaningful name match.
    // This avoids giving every unfamiliar exercise the exact same thumbnail.
    if ((!bestMatch || bestScore <= 0) && candidates.length > 0) {
      const fallbackIndex = fallbackIndexes[exercise.muscle] || 0;
      bestMatch = candidates[fallbackIndex % candidates.length];
      fallbackIndexes[exercise.muscle] = fallbackIndex + 1;
    }

    const imagePath = bestMatch?.images?.[0];
    if (imagePath) {
      const safePath = imagePath
        .split("/")
        .map((segment) => encodeURIComponent(segment))
        .join("/");
      result[lookupKey] = `${EXERCISE_IMAGE_BASE}${safePath}`;
    }
  }

  return result;
}

// Wikimedia Commons muscular illustrations. Credit and license are shown below the anatomy panel.
const BODY_IMAGES = {
  front:
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/13/Muscular_system.svg/500px-Muscular_system.svg.png",
  back:
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/90/Muscular_system-back.svg/500px-Muscular_system-back.svg.png",
};

type View = "front" | "back";
type Muscle = {
  id: string;
  name: string;
  view: View;
  x: number;
  y: number;
  description: string;
};
type Exercise = {
  name: string;
  muscle: string;
  level: string;
  setsCount: number;
  repsCount: number;
  target: string;
  rest: string;
  equipment: string;
  place: string;
  description: string;
};
type WorkoutLog = {
  id: number;
  profile_id: number;
  workout_date: string;
  exercise_name: string;
  sets: number;
  reps: number;
  duration_minutes: number;
  notes: string | null;
};

const exerciseNames: Record<string, string[]> = {
  Chest: [
    "Push-ups", "Dumbbell Bench Press", "Incline Push-ups", "Barbell Bench Press",
    "Incline Dumbbell Press", "Decline Push-ups", "Cable Fly", "Cable Crossover",
    "Chest Press Machine", "Pec Deck Machine", "Dumbbell Fly", "Decline Bench Press",
    "Dumbbell Pullover", "Chest Dips", "Smith Machine Bench Press",
  ],
  Shoulders: [
    "Dumbbell Shoulder Press", "Seated Arnold Press", "Dumbbell Lateral Raises",
    "Front Raises", "Reverse Dumbbell Fly", "Face Pulls", "Upright Rows",
    "Machine Shoulder Press", "Landmine Press", "Pike Push-ups", "Cable Lateral Raises",
    "Barbell Overhead Press",
  ],
  Biceps: [
    "Standing Dumbbell Curls", "Hammer Curls", "Barbell Curls", "Preacher Curls",
    "Concentration Curls", "Incline Dumbbell Curls", "Cable Bicep Curls",
    "EZ Bar Curls", "Spider Curls", "Reverse Curls",
  ],
  Forearms: [
    "Wrist Curls", "Reverse Wrist Curls", "Farmer's Carry", "Plate Pinches",
    "Dead Hangs", "Wrist Roller", "Reverse Barbell Curls",
  ],
  Abs: [
    "Crunches", "Reverse Crunches", "Plank", "Leg Raises", "Bicycle Crunches",
    "Dead Bug", "Mountain Climbers", "Hanging Knee Raises", "Ab Wheel Rollouts",
    "Hollow Body Hold", "V-Ups", "Toe Touches",
  ],
  Obliques: [
    "Side Plank", "Russian Twists", "Cable Woodchoppers", "Bicycle Twists",
    "Side Bends", "Pallof Press", "Heel Touches", "Hanging Side Knee Raises",
  ],
  Quadriceps: [
    "Bodyweight Squats", "Goblet Squats", "Barbell Back Squats", "Leg Press",
    "Leg Extensions", "Walking Lunges", "Bulgarian Split Squats", "Step-ups",
    "Front Squats", "Wall Sit", "Hack Squats", "Sissy Squats",
  ],
  Calves: [
    "Standing Calf Raises", "Seated Calf Raises", "Single-leg Calf Raises",
    "Donkey Calf Raises", "Leg Press Calf Raises", "Farmer's Toe Walk",
    "Calf Raises on a Step",
  ],
  Traps: [
    "Dumbbell Shrugs", "Barbell Shrugs", "Farmer's Carry", "Rack Pulls",
    "Upright Rows", "Face Pulls", "Smith Machine Shrugs",
  ],
  "Rear Delts": [
    "Reverse Pec Deck", "Bent-over Reverse Fly", "Cable Rear Delt Fly",
    "Face Pulls", "Incline Bench Rear Delt Raises", "Band Pull-aparts",
    "Wide-grip Rear Delt Rows",
  ],
  Lats: [
    "Lat Pulldown", "Pull-ups", "Assisted Pull-ups", "One-arm Dumbbell Row",
    "Seated Cable Row", "Straight-arm Pulldown", "T-bar Row", "Chest-supported Row",
    "Close-grip Lat Pulldown", "Inverted Rows", "Barbell Rows",
  ],
  Triceps: [
    "Tricep Pushdowns", "Overhead Tricep Extension", "Close-grip Push-ups",
    "Bench Dips", "Skull Crushers", "Dumbbell Kickbacks", "Close-grip Bench Press",
    "Rope Pushdowns", "Diamond Push-ups", "Single-arm Cable Extension",
  ],
  "Lower Back": [
    "Bird Dog", "Superman Hold", "Back Extensions", "Good Mornings",
    "Romanian Deadlift", "Hip Hinge Drill", "Reverse Hyperextensions",
    "Kettlebell Deadlift",
  ],
  Glutes: [
    "Glute Bridges", "Hip Thrusts", "Donkey Kicks", "Cable Kickbacks",
    "Sumo Squats", "Clamshells", "Fire Hydrants", "Single-leg Glute Bridge",
    "Step-ups", "Bulgarian Split Squats",
  ],
  Hamstrings: [
    "Romanian Deadlift", "Lying Leg Curls", "Seated Leg Curls", "Good Mornings",
    "Nordic Hamstring Curl", "Single-leg Deadlift", "Glute Ham Raises",
    "Stability Ball Hamstring Curls", "Kettlebell Swings",
  ],
};

const muscles: Muscle[] = [
  { id: "Shoulders", name: "Shoulders", view: "front", x: 29, y: 21, description: "Build shoulder strength and stability with controlled pressing and raising movements." },
  { id: "Chest", name: "Chest", view: "front", x: 51, y: 28, description: "Train your pectoral muscles with pushing and fly movements for balanced chest strength." },
  { id: "Biceps", name: "Biceps", view: "front", x: 28, y: 39, description: "Work the front of your upper arms with curls and controlled pulling movements." },
  { id: "Forearms", name: "Forearms", view: "front", x: 20, y: 52, description: "Improve grip strength and forearm endurance with wrist and carrying exercises." },
  { id: "Abs", name: "Abs", view: "front", x: 51, y: 46, description: "Strengthen your abdominal muscles and improve trunk control." },
  { id: "Obliques", name: "Obliques", view: "front", x: 64, y: 48, description: "Train the sides of your core with anti-rotation and controlled twisting movements." },
  { id: "Quadriceps", name: "Quads", view: "front", x: 43, y: 68, description: "Build the front thigh muscles with squats, lunges and knee-extension exercises." },
  { id: "Calves", name: "Calves", view: "front", x: 58, y: 85, description: "Strengthen the lower legs with standing, seated and single-leg calf work." },
  { id: "Traps", name: "Traps", view: "back", x: 50, y: 20, description: "Train the upper back and shoulder-supporting trapezius muscles." },
  { id: "Rear Delts", name: "Rear Delts", view: "back", x: 28, y: 25, description: "Develop the rear shoulder muscles for balanced shoulder strength." },
  { id: "Triceps", name: "Triceps", view: "back", x: 27, y: 39, description: "Train the back of your upper arms through extensions and pressing exercises." },
  { id: "Lats", name: "Lats", view: "back", x: 51, y: 39, description: "Build the large muscles of your back with rows and pulldown movements." },
  { id: "Lower Back", name: "Lower Back", view: "back", x: 51, y: 53, description: "Build lower-back endurance with controlled hip hinges and stability work." },
  { id: "Glutes", name: "Glutes", view: "back", x: 51, y: 65, description: "Strengthen the glute muscles with bridges, hip thrusts and single-leg movements." },
  { id: "Hamstrings", name: "Hamstrings", view: "back", x: 43, y: 75, description: "Train the back of your thighs with hip hinges and leg-curl movements." },
  { id: "Calves", name: "Calves", view: "back", x: 58, y: 86, description: "Work the posterior lower legs with controlled calf raises." },
];

function buildExercises(muscle: Muscle): Exercise[] {
  const names = exerciseNames[muscle.id] || [];
  const repValues = [10, 12, 12, 8, 15, 10, 12, 10, 12, 15, 8, 12, 10, 12, 15];
  const restValues = [60, 60, 75, 90, 60, 75, 90, 60, 75, 60, 90, 75, 60, 90, 75];

  return names.map((name, index) => {
    const isHold = /plank|hold|hang|carry|walk|wall sit/i.test(name);
    const reps = repValues[index % repValues.length];
    const setsCount = index === 3 || index === 10 ? 4 : 3;
    const level = index < 2 ? "Beginner" : index < 6 ? "Intermediate" : "Advanced";
    const equipment = /machine|cable|pec deck|leg press|hack squat/i.test(name)
      ? "Gym machine"
      : /barbell|smith|ez bar|rack pull/i.test(name)
        ? "Barbell"
        : /dumbbell|curl|fly|press|raise|row|deadlift|shrug|squat|lunge|thrust|extension/i.test(name)
          ? "Weights"
          : "Bodyweight / Mat";
    const place = equipment === "Gym machine" || equipment === "Barbell" ? "Gym" : "Home or Gym";

    return {
      name,
      muscle: muscle.name,
      level,
      setsCount,
      repsCount: isHold ? 0 : reps,
      target: isHold ? `${setsCount} sets Ã— 30 sec` : `${setsCount} sets Ã— ${reps} reps`,
      rest: `${restValues[index % restValues.length]} sec`,
      equipment,
      place,
      description: isHold
        ? `Hold a steady position and keep your ${muscle.name.toLowerCase()} engaged throughout the movement.`
        : `A focused ${muscle.name.toLowerCase()} exercise. Use a controlled range of motion and avoid swinging or rushing the reps.`,
    };
  });
}

const exerciseLibrary: Record<string, Exercise[]> = Object.fromEntries(
  muscles
    .filter((muscle, index, list) => list.findIndex((item) => item.id === muscle.id) === index)
    .map((muscle) => [muscle.id, buildExercises(muscle)])
);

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

export default function GymPage() {
  const [view, setView] = useState<View>("front");
  const [selectedMuscle, setSelectedMuscle] = useState("Chest");
  const [search, setSearch] = useState("");
  const [location, setLocation] = useState("All");
  const [today, setToday] = useState("");
  const [logs, setLogs] = useState<WorkoutLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [savingExercise, setSavingExercise] = useState("");
  const [message, setMessage] = useState("");
  const [exerciseImages, setExerciseImages] = useState<Record<string, string>>(
    EXERCISE_IMAGES
  );
  const [exerciseImagesLoading, setExerciseImagesLoading] = useState(true);

  async function loadWorkouts() {
    try {
      const response = await apiFetch(API);
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to load workouts");
      setLogs(data.workouts || []);
    } catch (error) {
      console.error(error);
      setMessage("Unable to load workout history. Check your backend server.");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    setToday(getToday());
    loadWorkouts();
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function loadExerciseImages() {
      try {
        const response = await fetch(EXERCISE_DATABASE_URL);
        if (!response.ok) {
          throw new Error("Exercise image database could not be loaded");
        }

        const database = (await response.json()) as ExerciseImageRecord[];
        const allLibraryExercises = Object.values(exerciseLibrary).flat();
        const imageMap = buildExerciseImageMap(database, allLibraryExercises);

        if (isMounted) {
          setExerciseImages(imageMap);
        }
      } catch (error) {
        console.error("Exercise image loading error:", error);
        // Keep the six bundled local images as a fallback if the image database is offline.
      } finally {
        if (isMounted) {
          setExerciseImagesLoading(false);
        }
      }
    }

    loadExerciseImages();

    return () => {
      isMounted = false;
    };
  }, []);

  const visibleMuscles = muscles.filter((muscle) => muscle.view === view);
  const activeMuscle = muscles.find((muscle) => muscle.id === selectedMuscle && muscle.view === view) || visibleMuscles[0];
  const allExercises = exerciseLibrary[activeMuscle.id] || [];

  const filteredExercises = useMemo(() => {
    return allExercises.filter((exercise) => {
      const matchesSearch = exercise.name.toLowerCase().includes(search.toLowerCase());
      const matchesLocation = location === "All" || exercise.place.includes(location);
      return matchesSearch && matchesLocation;
    });
  }, [allExercises, search, location]);

  const completedToday = logs.filter((log) => today && getDateString(log.workout_date) === today);
  const completedNames = completedToday.map((log) => log.exercise_name);
  const totalExercises = Object.values(exerciseLibrary).reduce((sum, list) => sum + list.length, 0);
  const totalMuscleGroups = Object.keys(exerciseLibrary).length;
  const todayProgress = Math.min(100, Math.round((completedToday.length / 6) * 100));

  function selectView(nextView: View) {
    setView(nextView);
    const first = muscles.find((muscle) => muscle.view === nextView);
    if (first) setSelectedMuscle(first.id);
    setSearch("");
    setLocation("All");
  }

  async function toggleComplete(exercise: Exercise) {
    if (!today) return;
    setMessage("");
    setSavingExercise(exercise.name);

    try {
      const existingLog = completedToday.find((log) => log.exercise_name === exercise.name);

      if (existingLog) {
        const response = await apiFetch(`${API}/${existingLog.id}`, { method: "DELETE" });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "Unable to remove workout");
        setLogs((previous) => previous.filter((log) => log.id !== existingLog.id));
        setMessage("Workout removed successfully.");
      } else {
        const response = await apiFetch(API, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            workoutDate: today,
            exerciseName: exercise.name,
            sets: exercise.setsCount,
            reps: exercise.repsCount,
            durationMinutes: 0,
            notes: `Completed from Muscle Explorer - ${activeMuscle.name}`,
          }),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "Unable to save workout");
        await loadWorkouts();
        setMessage("Workout saved successfully!");
      }
    } catch (error) {
      console.error(error);
      setMessage(error instanceof Error ? error.message : "Something went wrong");
    } finally {
      setSavingExercise("");
    }
  }

  async function deleteWorkout(id: number) {
    try {
      const response = await apiFetch(`${API}/${id}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to delete workout");
      setLogs((previous) => previous.filter((log) => log.id !== id));
      setMessage("Workout deleted successfully.");
    } catch (error) {
      console.error(error);
      setMessage(error instanceof Error ? error.message : "Unable to delete workout");
    }
  }

  return (
    <div className="min-h-screen bg-[#090909] text-zinc-100">
      <div className="flex min-h-screen">
        {/* Left sidebar */}
        <aside className="hidden w-[220px] shrink-0 flex-col border-r border-[#292929]/70 bg-[#141414] px-4 py-6 xl:flex">
          <Link href="/" className="mb-10 flex items-center gap-2 px-2 text-xl font-extrabold tracking-tight text-white">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#A3FF12]/10 text-[#A3FF12]"><Activity size={23} /></span>
            FitLife AI
          </Link>

          <nav className="space-y-2">
            <Link href="/" className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-zinc-400 transition hover:bg-[#1c1c1c] hover:text-[#A3FF12]">
              <LayoutDashboard size={19} /> Dashboard
            </Link>
            <div className="flex items-center gap-3 rounded-xl bg-[#e8f7ef] px-4 py-3 text-sm font-bold text-[#A3FF12]">
              <Dumbbell size={19} /> Gym
            </div>
            <Link href="/diet" className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-zinc-400 transition hover:bg-[#1c1c1c] hover:text-[#A3FF12]">
              <Utensils size={19} /> Diet
            </Link>
            <Link href="/skin-care" className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-zinc-400 transition hover:bg-[#1c1c1c] hover:text-[#A3FF12]">
              <Sparkles size={19} /> Skin Care
            </Link>
            <Link href="/body-analysis" className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-zinc-400 transition hover:bg-[#1c1c1c] hover:text-[#A3FF12]">
              <TrendingUp size={19} /> Progress
            </Link>
            <Link href="/profile" className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-zinc-400 transition hover:bg-[#1c1c1c] hover:text-[#A3FF12]">
              <UserRound size={19} /> Profile
            </Link>
            <button type="button" className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-medium text-zinc-400 transition hover:bg-[#1c1c1c] hover:text-[#A3FF12]">
              <Settings size={19} /> Settings
            </button>
          </nav>

          <div className="mt-auto overflow-hidden rounded-2xl bg-gradient-to-br from-[#e1f7e9] to-[#b6e8ce] p-4">
            <p className="text-base font-bold leading-6 text-emerald-950">Stay Fit<br />Stay Healthy</p>
            <div className="my-4 flex h-24 items-center justify-center rounded-xl bg-[#141414]/45 text-[#A3FF12]">
              <Dumbbell size={65} strokeWidth={1.4} />
            </div>
            <Link href="/" className="inline-flex items-center gap-2 rounded-full bg-emerald-800 px-4 py-2 text-xs font-semibold text-white">
              Keep Going <ArrowRight size={14} />
            </Link>
          </div>
        </aside>

        {/* Main content */}
        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-20 flex h-[70px] items-center gap-4 border-b border-[#292929]/70 bg-[#090909]/95 px-4 backdrop-blur sm:px-7">
            <div className="relative max-w-[620px] flex-1">
              <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#A3FF12]" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search exercises, muscles..."
                className="w-full rounded-full border-0 bg-[#222222]/90 py-3 pl-11 pr-4 text-sm outline-none ring-1 ring-transparent transition focus:ring-emerald-200"
              />
            </div>
            <button type="button" className="relative rounded-full p-2.5 text-zinc-300 hover:bg-[#222222]" aria-label="Notifications">
              <Bell size={21} />
              {completedToday.length > 0 && <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-rose-500" />}
            </button>
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#064e3b] text-sm font-bold text-white">F</div>
          </header>

          <main className="mx-auto max-w-[1680px] p-4 sm:p-6">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
              <div>
                <Link href="/" className="mb-3 inline-flex items-center gap-2 text-sm font-medium text-[#A3FF12] hover:text-emerald-950">
                  <ArrowLeft size={16} /> Back to Dashboard
                </Link>
                <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-[36px]">Gym &amp; Exercise</h1>
                <p className="mt-1 text-sm text-zinc-400">Explore muscle groups, click on body parts to see exercises.</p>
              </div>

              <div className="grid grid-cols-3 gap-2 sm:gap-3">
                <div className="flex min-w-[100px] items-center gap-2 rounded-2xl border border-[#292929] bg-[#141414] px-3 py-3 shadow-sm sm:min-w-[138px] sm:px-4">
                  <span className="hidden h-10 w-10 items-center justify-center rounded-full bg-[#A3FF12]/10 text-[#A3FF12] sm:flex"><Dumbbell size={21} /></span>
                  <div><p className="text-lg font-extrabold text-white sm:text-2xl">{totalExercises}+</p><p className="text-[10px] text-zinc-400 sm:text-xs">Exercises</p></div>
                </div>
                <div className="flex min-w-[100px] items-center gap-2 rounded-2xl border border-[#292929] bg-[#141414] px-3 py-3 shadow-sm sm:min-w-[138px] sm:px-4">
                  <span className="hidden h-10 w-10 items-center justify-center rounded-full bg-rose-50 text-rose-600 sm:flex"><Target size={21} /></span>
                  <div><p className="text-lg font-extrabold text-white sm:text-2xl">{totalMuscleGroups}</p><p className="text-[10px] text-zinc-400 sm:text-xs">Muscle Groups</p></div>
                </div>
                <div className="flex min-w-[100px] items-center gap-2 rounded-2xl border border-[#292929] bg-[#141414] px-3 py-3 shadow-sm sm:min-w-[138px] sm:px-4">
                  <span className="hidden h-10 w-10 items-center justify-center rounded-full bg-[#292016] text-orange-500 sm:flex"><Flame size={21} /></span>
                  <div><p className="text-lg font-extrabold text-white sm:text-2xl">{todayProgress}%</p><p className="text-[10px] text-zinc-400 sm:text-xs">Today's Progress</p></div>
                </div>
              </div>
            </div>

            {message && (
              <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-[#A3FF12]/30 bg-[#A3FF12]/10 px-4 py-3 text-sm text-[#A3FF12]">
                {message}
                <button onClick={() => setMessage("")} aria-label="Dismiss message" className="font-bold">Ã—</button>
              </div>
            )}

            <div className="grid items-start gap-5 2xl:grid-cols-[minmax(380px,0.78fr)_minmax(600px,1.35fr)]">
              {/* Anatomy panel */}
              <section className="overflow-hidden rounded-3xl border border-[#292929] bg-[#141414] shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#292929] px-5 py-4">
                  <div>
                    <h2 className="text-lg font-bold text-white">Muscle Anatomy</h2>
                    <p className="mt-0.5 text-xs text-zinc-500">Choose a muscle to explore</p>
                  </div>
                  <div className="flex rounded-full bg-[#222222] p-1">
                    <button onClick={() => selectView("front")} className={`rounded-full px-4 py-2 text-xs font-bold transition ${view === "front" ? "bg-emerald-800 text-white shadow-sm" : "text-zinc-300 hover:bg-[#141414]"}`}>Front View</button>
                    <button onClick={() => selectView("back")} className={`rounded-full px-4 py-2 text-xs font-bold transition ${view === "back" ? "bg-emerald-800 text-white shadow-sm" : "text-zinc-300 hover:bg-[#141414]"}`}>Back View</button>
                  </div>
                </div>

                <div className="relative mx-auto flex min-h-[540px] max-w-[510px] items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_center,_#e6f7ee_0%,_#f8fbf9_58%,_#ffffff_100%)] px-4 py-5">
                  <div className="pointer-events-none absolute bottom-6 left-1/2 h-14 w-[65%] -translate-x-1/2 rounded-[50%] bg-emerald-900/10 blur-xl" />
                  <div className="relative h-[500px] w-full max-w-[360px]">
                    <img
                      src={BODY_IMAGES[view]}
                      alt={`${view === "front" ? "Front" : "Back"} view of the human muscular system`}
                      className="h-full w-full object-contain drop-shadow-[0_12px_18px_rgba(15,70,47,0.12)]"
                      loading="eager"
                    />
                    {visibleMuscles.map((muscle) => {
                      const active = activeMuscle.id === muscle.id;
                      return (
                        <button
                          key={`${view}-${muscle.id}`}
                          type="button"
                          title={`Select ${muscle.name}`}
                          aria-label={`Select ${muscle.name}`}
                          onClick={() => setSelectedMuscle(muscle.id)}
                          style={{ left: `${muscle.x}%`, top: `${muscle.y}%` }}
                          className="group absolute z-10 -translate-x-1/2 -translate-y-1/2 rounded-full p-1.5 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        >
                          <span className={`block rounded-full border-[3px] border-white shadow-lg transition-all ${active ? "h-6 w-6 bg-[#A3FF12] ring-4 ring-emerald-300/50" : "h-4 w-4 bg-[#A3FF12]/100 group-hover:scale-125 group-hover:bg-[#A3FF12]"}`} />
                          {active && <span className="absolute left-1/2 top-full mt-1 -translate-x-1/2 whitespace-nowrap rounded-full bg-emerald-900 px-2.5 py-1 text-[10px] font-bold text-white shadow-md">{muscle.name}</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="border-t border-[#292929] px-4 py-4 sm:px-5">
                  <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.16em] text-zinc-500">Select muscle group</p>
                  <div className="flex flex-wrap gap-2">
                    {visibleMuscles.map((muscle) => (
                      <button
                        key={muscle.id}
                        onClick={() => setSelectedMuscle(muscle.id)}
                        className={`rounded-full border px-3 py-2 text-xs font-semibold transition ${activeMuscle.id === muscle.id ? "border-emerald-700 bg-[#A3FF12] text-white" : "border-[#292929] bg-[#141414] text-zinc-300 hover:border-emerald-300 hover:text-[#A3FF12]"}`}
                      >
                        {muscle.name}
                      </button>
                    ))}
                  </div>
                  <p className="mt-4 text-[10px] leading-5 text-zinc-500">
                    Anatomy artwork: Termininja, Wikimedia Commons, licensed under <a className="underline hover:text-[#A3FF12]" href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noreferrer">CC BY-SA 3.0</a>. <a className="underline hover:text-[#A3FF12]" href="https://commons.wikimedia.org/wiki/File:Muscular_system.svg" target="_blank" rel="noreferrer">Front source</a> Â· <a className="underline hover:text-[#A3FF12]" href="https://commons.wikimedia.org/wiki/File:Muscular_system-back.svg" target="_blank" rel="noreferrer">Back source</a>.
                  </p>
                </div>
              </section>

              {/* Selected muscle and exercise library */}
              <section className="min-w-0">
                <div className="mb-4 rounded-3xl border border-[#A3FF12]/30 bg-gradient-to-r from-[#d9f4e5] via-[#e7f9ee] to-[#c8f0d6] p-5 shadow-sm sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className="flex h-[94px] w-[94px] shrink-0 items-center justify-center rounded-2xl border border-white/70 bg-[#141414]/75 text-[#A3FF12] shadow-sm">
                        <Dumbbell size={48} strokeWidth={1.6} />
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-[0.17em] text-[#A3FF12]">Selected muscle</p>
                        <h2 className="mt-1 text-2xl font-extrabold text-white">{activeMuscle.name}</h2>
                        <p className="mt-1 max-w-xl text-sm leading-5 text-zinc-300">{activeMuscle.description}</p>
                      </div>
                    </div>
                    <span className="rounded-full border border-emerald-200 bg-[#141414]/70 px-4 py-2 text-xs font-bold text-emerald-900">
                      {allExercises.length} Exercises
                    </span>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <span className="inline-flex items-center gap-2 rounded-full bg-[#141414]/65 px-3 py-2 text-xs font-medium text-zinc-200"><Target size={15} className="text-[#A3FF12]" /> Target: {activeMuscle.name}</span>
                    <span className="inline-flex items-center gap-2 rounded-full bg-[#141414]/65 px-3 py-2 text-xs font-medium text-zinc-200"><TrendingUp size={15} className="text-[#A3FF12]" /> Beginner to Advanced</span>
                    <span className="inline-flex items-center gap-2 rounded-full bg-[#141414]/65 px-3 py-2 text-xs font-medium text-zinc-200"><Home size={15} className="text-[#A3FF12]" /> Home &amp; Gym options</span>
                  </div>
                </div>

                <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-extrabold text-white">{activeMuscle.name} Exercises</h2>
                    <p className="mt-1 text-xs text-zinc-400">{filteredExercises.length} exercises matching your filters</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {["All", "Home", "Gym"].map((item) => (
                      <button key={item} onClick={() => setLocation(item)} className={`rounded-full px-4 py-2 text-xs font-bold transition ${location === item ? "bg-emerald-800 text-white" : "border border-[#292929] bg-[#141414] text-zinc-300 hover:border-emerald-300"}`}>
                        {item === "Home" ? <Home size={13} className="mr-1 inline" /> : item === "Gym" ? <Building2 size={13} className="mr-1 inline" /> : null}{item}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mb-4 flex items-center gap-2 rounded-xl border border-[#292929] bg-[#141414] px-3 py-2.5">
                  <Search size={16} className="text-zinc-500" />
                  <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={`Search ${activeMuscle.name.toLowerCase()} exercises...`} className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-zinc-500" />
                  {search && <button onClick={() => setSearch("")} className="text-xs font-semibold text-[#A3FF12]">Clear</button>}
                </div>

                {isLoading ? (
                  <div className="rounded-2xl border border-[#292929] bg-[#141414] p-10 text-center text-sm text-zinc-400">Loading exercises and workout history...</div>
                ) : filteredExercises.length === 0 ? (
                  <div className="rounded-2xl border border-[#292929] bg-[#141414] p-10 text-center text-sm text-zinc-400">No exercises found. Try another search or location.</div>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
                    {filteredExercises.map((exercise, index) => {
                      const done = completedNames.includes(exercise.name);
                      const busy = savingExercise === exercise.name;
                      const variant = index % 3;
                      const imageUrl =
                        exerciseImages[`${exercise.muscle}::${exercise.name}`] ||
                        EXERCISE_IMAGES[exercise.name];
                      return (
                        <article key={`${activeMuscle.id}-${exercise.name}`} className="group overflow-hidden rounded-2xl border border-[#292929] bg-[#141414] p-3 shadow-sm transition hover:-translate-y-0.5 hover:border-[#A3FF12]/30 hover:shadow-md">
                          <div className={`relative flex h-[150px] items-center justify-center overflow-hidden rounded-xl ${variant === 0 ? "bg-gradient-to-br from-[#edf8f1] to-[#d4efdf]" : variant === 1 ? "bg-gradient-to-br from-[#f0f4f5] to-[#dfe9e8]" : "bg-gradient-to-br from-[#f8f4ef] to-[#efe4d8]"}`}>
                            <Dumbbell size={48} strokeWidth={1.25} className="absolute text-emerald-900/25" />
                            {imageUrl ? (
                              <img
                                src={imageUrl}
                                alt={`${exercise.name} demonstration`}
                                className="h-full w-full object-contain p-1 transition duration-300 group-hover:scale-[1.03]"
                                loading="lazy"
                                referrerPolicy="no-referrer"
                                onError={(event) => {
                                  event.currentTarget.style.display = "none";
                                }}
                              />
                            ) : (
                              <>
                                <div className="absolute -right-5 -top-7 h-24 w-24 rounded-full bg-[#141414]/35" />
                                <div className="absolute -bottom-10 -left-3 h-24 w-24 rounded-full bg-[#141414]/35" />
                                <Dumbbell size={62} strokeWidth={1.25} className="relative text-emerald-900/70 transition duration-300 group-hover:scale-110" />
                              </>
                            )}
                            <span className={`absolute right-2 top-2 rounded-full px-2.5 py-1 text-[10px] font-bold ${exercise.level === "Beginner" ? "bg-[#A3FF12]/15 text-[#A3FF12]" : exercise.level === "Intermediate" ? "bg-amber-100 text-amber-800" : "bg-rose-100 text-rose-700"}`}>
                              {exercise.level}
                            </span>
                          </div>
                          <div className="px-1 pb-1 pt-3">
                            <h3 className="min-h-[40px] text-sm font-extrabold leading-5 text-white">{exercise.name}</h3>
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              <span className="rounded-full bg-[#222222] px-2 py-1 text-[10px] font-semibold text-zinc-300"><Dumbbell size={11} className="mr-1 inline" />{exercise.target}</span>
                              <span className="rounded-full bg-[#222222] px-2 py-1 text-[10px] font-semibold text-zinc-300"><Clock3 size={11} className="mr-1 inline" />{exercise.rest}</span>
                            </div>
                            <p className="mt-2 min-h-[34px] text-[11px] leading-4 text-zinc-400">{exercise.description}</p>
                            <p className="mb-3 text-[10px] text-zinc-500">Equipment: {exercise.equipment}</p>
                            <button
                              onClick={() => toggleComplete(exercise)}
                              disabled={!today || busy}
                              className={`flex w-full items-center justify-center gap-2 rounded-full px-3 py-2.5 text-xs font-bold transition disabled:opacity-60 ${done ? "border border-emerald-200 bg-[#A3FF12]/10 text-[#A3FF12]" : "bg-gradient-to-r from-emerald-700 to-emerald-600 text-white hover:from-emerald-800 hover:to-emerald-700"}`}
                            >
                              {busy ? "Saving..." : done ? <><CheckCircle2 size={14} /> Completed Â· Undo</> : <><CheckCircle2 size={14} /> Mark Complete</>}
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>

            {/* Workout history and progress */}
            <div className="mt-5 grid gap-5 xl:grid-cols-[1.2fr_0.8fr]">
              <section className="rounded-3xl border border-[#292929] bg-[#141414] p-5 shadow-sm">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="rounded-xl bg-[#A3FF12]/10 p-2.5 text-[#A3FF12]"><CalendarDays size={20} /></span>
                    <div><h2 className="font-extrabold text-white">Workout History</h2><p className="mt-0.5 text-xs text-zinc-500">Your saved workout activity</p></div>
                  </div>
                  <span className="rounded-full bg-[#222222] px-3 py-1.5 text-xs font-semibold text-zinc-300">{logs.length} records</span>
                </div>
                {isLoading ? (
                  <p className="rounded-xl bg-[#1c1c1c] p-5 text-sm text-zinc-400">Loading history...</p>
                ) : logs.length === 0 ? (
                  <div className="rounded-2xl bg-[#1c1c1c] p-7 text-center">
                    <Dumbbell size={27} className="mx-auto mb-2 text-slate-300" />
                    <p className="text-sm font-semibold text-zinc-200">No workouts saved yet</p>
                    <p className="mt-1 text-xs text-zinc-500">Mark an exercise complete to start your history.</p>
                  </div>
                ) : (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {logs.slice(0, 8).map((log) => (
                      <div key={log.id} className="flex items-center justify-between gap-3 rounded-xl bg-[#1c1c1c] p-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="rounded-lg bg-[#141414] p-2 text-[#A3FF12]"><CheckCircle2 size={17} /></span>
                          <div className="min-w-0"><p className="truncate text-xs font-bold text-zinc-100">{log.exercise_name}</p><p className="mt-1 text-[10px] text-zinc-400">{getDateString(log.workout_date)} Â· {log.sets} sets{log.reps > 0 ? ` Â· ${log.reps} reps` : ""}</p></div>
                        </div>
                        <button onClick={() => deleteWorkout(log.id)} title="Delete workout" className="rounded-lg p-2 text-zinc-500 transition hover:bg-rose-50 hover:text-rose-600"><Trash2 size={15} /></button>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="rounded-3xl border border-[#292929] bg-[#141414] p-5 shadow-sm">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3"><span className="rounded-xl bg-[#A3FF12]/10 p-2.5 text-[#A3FF12]"><TrendingUp size={20} /></span><div><h2 className="font-extrabold text-white">Today's Workout Progress</h2><p className="mt-0.5 text-xs text-zinc-500">Keep building consistency</p></div></div>
                  <span className="text-xs font-semibold text-[#A3FF12]">Today</span>
                </div>
                <div className="mt-5 flex items-center gap-5">
                  <div className="relative flex h-28 w-28 shrink-0 items-center justify-center rounded-full" style={{ background: `conic-gradient(#059669 ${todayProgress * 3.6}deg, #e8efeb 0deg)` }}>
                    <div className="flex h-[82px] w-[82px] flex-col items-center justify-center rounded-full bg-[#141414]"><span className="text-2xl font-extrabold text-white">{todayProgress}%</span><span className="text-[10px] text-zinc-500">Complete</span></div>
                  </div>
                  <div className="min-w-0 flex-1 space-y-3">
                    <div className="flex items-center justify-between gap-2 text-xs"><span className="text-zinc-400">Exercises completed</span><strong className="text-white">{completedToday.length}</strong></div>
                    <div className="h-2 overflow-hidden rounded-full bg-[#222222]"><div className="h-full rounded-full bg-[#A3FF12] transition-all" style={{ width: `${todayProgress}%` }} /></div>
                    <p className="text-xs leading-5 text-zinc-400">Complete a few exercises every day and track your progress here.</p>
                  </div>
                </div>
                <div className="mt-5 rounded-xl bg-[#A3FF12]/10 px-4 py-3 text-xs leading-5 text-emerald-900"><strong>Pro tip:</strong> Warm up first, use controlled movements and allow your muscles time to recover.</div>
              </section>
            </div>

            <p className="mt-5 rounded-2xl border border-amber-100 bg-[#2b2417] p-4 text-xs leading-5 text-amber-800">
              Exercise sets and repetitions are general starting suggestions, not a personalized training prescription. Use proper form, choose a comfortable level and stop if you feel pain, dizziness or unusual breathlessness. Exercise demonstration photos are loaded from the public-domain Free Exercise DB and require an internet connection.
            </p>
          </main>
        </div>
      </div>
    </div>
  );
}


