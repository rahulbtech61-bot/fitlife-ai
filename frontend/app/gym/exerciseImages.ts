
type ExerciseInput = {
  name: string;
  muscle: string;
};

type DatabaseExercise = {
  name: string;
  images?: string[];
  primaryMuscles?: string[];
  secondaryMuscles?: string[];
};

const DATA_URL =
  "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json";

const IMAGE_BASE =
  "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/";

const MUSCLE_ALIASES: Record<string, string[]> = {
  Shoulders: ["shoulders"],
  Chest: ["chest"],
  Biceps: ["biceps"],
  Forearms: ["forearms"],
  Abs: ["abdominals"],
  Obliques: ["abdominals"],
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

function normalize(value: string): string {
  return value
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function getTokens(value: string): string[] {
  return normalize(value)
    .split(" ")
    .filter(
      (word) =>
        word.length > 2 &&
        !["the", "and", "with", "for", "from"].includes(word)
    )
    .map((word) => {
      if (word.endsWith("ies") && word.length > 4) {
        return word.slice(0, -3) + "y";
      }

      if (
        word.endsWith("s") &&
        word.length > 4 &&
        !word.endsWith("ss")
      ) {
        return word.slice(0, -1);
      }

      return word;
    });
}

export async function loadExerciseImageMap(
  exercises: ExerciseInput[]
): Promise<Record<string, string>> {
  const response = await fetch(DATA_URL);

  if (!response.ok) {
    throw new Error("Exercise image database could not be loaded");
  }

  const database: DatabaseExercise[] = await response.json();

  const available = database.filter(
    (item) => item.images && item.images.length > 0
  );

  const imageMap: Record<string, string> = {};

  for (const exercise of exercises) {
    const exerciseName = normalize(exercise.name);

    // First preference: exact exercise name
    let match = available.find(
      (item) => normalize(item.name) === exerciseName
    );

    if (!match) {
      const aliases = MUSCLE_ALIASES[exercise.muscle] || [];

      const sameMuscle = available.filter((item) => {
        const primary = item.primaryMuscles || [];
        const secondary = item.secondaryMuscles || [];

        return [...primary, ...secondary].some((muscle) =>
          aliases.some(
            (alias) => normalize(muscle) === normalize(alias)
          )
        );
      });

      const candidates = sameMuscle.length
        ? sameMuscle
        : available;

      const exerciseTokens = new Set(getTokens(exercise.name));

      let bestScore = -1;

      for (const candidate of candidates) {
        const candidateTokens = getTokens(candidate.name);
        const overlap = candidateTokens.filter((token) =>
          exerciseTokens.has(token)
        ).length;

        const primaryMatch = (candidate.primaryMuscles || []).some(
          (muscle) =>
            aliases.some(
              (alias) => normalize(muscle) === normalize(alias)
            )
        );

        const score =
          overlap * 20 +
          (primaryMatch ? 30 : 0);

        if (score > bestScore) {
          bestScore = score;
          match = candidate;
        }
      }
    }

    const imagePath = match?.images?.[0];

    if (imagePath) {
      imageMap[exercise.name] =
        IMAGE_BASE + encodeURI(imagePath);
    }
  }

  return imageMap;
}
