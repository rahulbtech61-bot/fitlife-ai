
"use client";

import { useState } from "react";
import { FileDown, LoaderCircle } from "lucide-react";
import { apiFetch } from "@/lib/api";

type Data = Record<string, any>;
type RGB = [number, number, number];

const PHOTO_URLS = {
  cover: "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=1000&auto=format&fit=crop&q=80",
  food1: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=700&auto=format&fit=crop&q=80",
  food2: "https://images.unsplash.com/photo-1512621776951-a57141f2e394?w=700&auto=format&fit=crop&q=80",
  food3: "https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=700&auto=format&fit=crop&q=80",
  gym: "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=900&auto=format&fit=crop&q=80",
  skin: "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?w=900&auto=format&fit=crop&q=80",
  hair: "https://images.unsplash.com/photo-1527799820374-dcf8d9d4a388?w=900&auto=format&fit=crop&q=80",
};

function record(value: any): Data | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Data)
    : null;
}

function parse(value: any): any {
  if (typeof value !== "string") return value;

  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

function value(
  source: Data | null,
  keys: string[],
  fallback = "Not available"
): string {
  if (!source) return fallback;

  for (const key of keys) {
    const item = source[key];

    if (typeof item === "string" && item.trim()) return item;
    if (typeof item === "number" && Number.isFinite(item)) {
      return String(item);
    }
    if (typeof item === "boolean") return item ? "Yes" : "No";
  }

  return fallback;
}

function list(input: any): any[] {
  const parsed = parse(input);
  return Array.isArray(parsed) ? parsed : [];
}

function clean(input: any): string {
  return String(input ?? "")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// All PDF data requests now use the shared API helper.
// This sends requests to Railway in production and localhost in development.
async function fetchData(endpoint: string): Promise<any> {
  const response = await apiFetch(endpoint);
  const body = await response.text();

  let data: any;

  try {
    data = JSON.parse(body);
  } catch {
    throw new Error(`Invalid response from ${endpoint}`);
  }

  if (!response.ok) {
    throw new Error(data?.message || `Unable to load ${endpoint}`);
  }

  return data;
}

function reportDate() {
  const date = new Date();

  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
    2,
    "0"
  )}-${String(date.getDate()).padStart(2, "0")}`;
}

async function loadPhoto(url: string): Promise<string | null> {
  return new Promise((resolve) => {
    const image = new Image();
    image.crossOrigin = "anonymous";

    image.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = image.naturalWidth;
        canvas.height = image.naturalHeight;

        const context = canvas.getContext("2d");

        if (!context) return resolve(null);

        context.drawImage(image, 0, 0);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      } catch {
        resolve(null);
      }
    };

    image.onerror = () => resolve(null);
    image.src = url;
  });
}

export default function DownloadWellnessPDF() {
  const [isGenerating, setIsGenerating] = useState(false);
  const [message, setMessage] = useState("");

  async function downloadReport() {
    setIsGenerating(true);
    setMessage("");

    try {
      const endpoints = [
        "/profiles",
        "/body-analysis",
        "/diet",
        "/workouts",
        "/skincare",
        "/haircare",
      ];

      const results = await Promise.allSettled(
        endpoints.map(fetchData)
      );

      const responseAt = (index: number) =>
        results[index].status === "fulfilled"
          ? results[index].value
          : null;

      const profileResponse = responseAt(0);
      const analysisResponse = responseAt(1);
      const dietResponse = responseAt(2);
      const workoutResponse = responseAt(3);
      const skinResponse = responseAt(4);
      const hairResponse = responseAt(5);

      const profile =
        record(profileResponse?.profile) ||
        record(profileResponse?.data?.profile);

      const analysis =
        record(analysisResponse?.analysis) ||
        record(analysisResponse?.bodyAnalysis) ||
        record(analysisResponse?.result);

      const diet = record(dietResponse?.plan);
      const dietDetails = record(parse(diet?.plan));

      const workouts = list(workoutResponse?.workouts)
        .map(record)
        .filter(Boolean) as Data[];

      const skin =
        record(skinResponse?.plan) ||
        record(skinResponse?.data);

      const hair =
        record(hairResponse?.plan) ||
        record(hairResponse?.data);

      if (!profile) {
        throw new Error(
          "Profile data could not be loaded. Please login and save your profile first."
        );
      }

      // Download all report photos together.
      // Failed image requests do not stop PDF creation.
      const photoEntries = await Promise.all(
        Object.entries(PHOTO_URLS).map(async ([key, url]) => [
          key,
          await loadPhoto(url),
        ] as const)
      );

      const photos = Object.fromEntries(photoEntries) as Record<
        string,
        string | null
      >;

      const { jsPDF } = await import("jspdf");
      const pdf = new jsPDF("p", "mm", "a4");

      pdf.setProperties({
        title: "FitLife AI - Personal Wellness Report",
        subject: "Personal nutrition, fitness and wellness report",
        author: "FitBytes.ai",
      });

      const W = pdf.internal.pageSize.getWidth();
      const H = pdf.internal.pageSize.getHeight();
      const M = 14;
      const CW = W - M * 2;

      const green: RGB = [163, 255, 18];
      const emerald: RGB = [163, 255, 18];
      const dark: RGB = [245, 245, 245];
      const muted: RGB = [165, 165, 165];
      const orange: RGB = [238, 151, 65];

      let y = 17;

      function bg() {
        pdf.setFillColor(9, 9, 9);
        pdf.rect(0, 0, W, H, "F");
      }

      function addPage() {
        pdf.addPage();
        y = 17;
        bg();
      }

      function space(height: number) {
        if (y + height > H - 18) addPage();
      }

      function text(
        input: any,
        x: number,
        top: number,
        options: {
          size?: number;
          color?: RGB;
          bold?: boolean;
          maxWidth?: number;
        } = {}
      ) {
        const content = clean(input);
        if (!content) return;

        pdf.setFont(
          "helvetica",
          options.bold ? "bold" : "normal"
        );
        pdf.setFontSize(options.size ?? 9);

        const c = options.color ?? dark;

        pdf.setTextColor(c[0], c[1], c[2]);

        const lines = options.maxWidth
          ? pdf.splitTextToSize(content, options.maxWidth)
          : [content];

        pdf.text(lines, x, top);
      }

      function paragraph(
        input: any,
        options: {
          size?: number;
          color?: RGB;
          bold?: boolean;
        } = {}
      ) {
        const content = clean(input);
        if (!content) return;

        const size = options.size ?? 8.5;

        pdf.setFont(
          "helvetica",
          options.bold ? "bold" : "normal"
        );
        pdf.setFontSize(size);

        const lines = pdf.splitTextToSize(content, CW);
        const height = lines.length * 4.5 + 3;

        space(height);

        pdf.setTextColor(...(options.color ?? muted));
        pdf.text(lines, M, y);

        y += height;
      }

      function photo(
        data: string | null | undefined,
        x: number,
        top: number,
        width: number,
        height: number
      ) {
        if (!data) return false;

        try {
          pdf.addImage(
            data,
            "JPEG",
            x,
            top,
            width,
            height,
            undefined,
            "FAST"
          );

          pdf.setDrawColor(65, 65, 65);
          pdf.roundedRect(x, top, width, height, 2, 2, "S");

          return true;
        } catch {
          return false;
        }
      }

      function section(
        title: string,
        subtitle?: string,
        image?: string | null
      ) {
        space(22);
        y += 3;

        pdf.setFillColor(25, 25, 25);
        pdf.setDrawColor(48, 48, 48);
        pdf.roundedRect(M, y - 5, CW, 12, 2, 2, "FD");

        pdf.setFillColor(...emerald);
        pdf.roundedRect(M, y - 5, 2, 12, 1, 1, "F");

        text(title.toUpperCase(), M + 6, y + 2, {
          size: 10,
          color: green,
          bold: true,
        });

        if (image) {
          photo(image, W - M - 19, y - 3.5, 15, 9);
        }

        y += 13;

        if (subtitle) {
          paragraph(subtitle, {
            size: 8,
            color: muted,
          });
        }
      }

      function metricCard(
        x: number,
        top: number,
        width: number,
        label: string,
        number: string,
        unit = ""
      ) {
        pdf.setFillColor(20, 20, 20);
        pdf.setDrawColor(48, 48, 48);
        pdf.roundedRect(x, top, width, 25, 3, 3, "FD");

        pdf.setFillColor(...green);
        pdf.roundedRect(x + 3, top + 4, 1.2, 15, 0.5, 0.5, "F");

        text(label.toUpperCase(), x + 7, top + 8, {
          size: 6.5,
          color: muted,
          bold: true,
        });

        text(`${number} ${unit}`.trim(), x + 7, top + 19, {
          size: 12,
          color: green,
          bold: true,
        });
      }

      function field(label: string, val: any) {
        space(8);

        text(`${label}:`, M + 1, y, {
          size: 8.5,
          color: muted,
          bold: true,
        });

        text(clean(val || "Not available"), M + 42, y, {
          size: 8.5,
          color: dark,
          maxWidth: CW - 44,
        });

        y += 6;
      }

      function drawBar(
        label: string,
        amount: number,
        max: number,
        color: RGB,
        unit: string
      ) {
        space(13);

        text(label, M, y, {
          size: 8,
          color: dark,
          bold: true,
        });

        text(`${amount}${unit}`, W - M, y, {
          size: 8,
          color: green,
          bold: true,
        });

        pdf.setFillColor(48, 48, 48);
        pdf.roundedRect(M, y + 2, CW, 3, 1, 1, "F");

        pdf.setFillColor(...color);
        pdf.roundedRect(
          M,
          y + 2,
          Math.max(1, CW * Math.min(amount / (max || 1), 1)),
          3,
          1,
          1,
          "F"
        );

        y += 11;
      }

      function mealCard(
        x: number,
        top: number,
        width: number,
        title: string,
        meal: any,
        foodPhoto: string | null
      ) {
        const height = 44;

        pdf.setFillColor(20, 20, 20);
        pdf.setDrawColor(48, 48, 48);
        pdf.roundedRect(x, top, width, height, 3, 3, "FD");

        const hasPhoto = photo(
          foodPhoto,
          x + 3,
          top + 4,
          22,
          22
        );

        if (!hasPhoto) {
          pdf.setFillColor(163, 255, 18);
          pdf.circle(x + 14, top + 15, 8, "F");

          pdf.setFillColor(20, 20, 20);
          pdf.circle(x + 14, top + 15, 6, "F");

          pdf.setFillColor(238, 151, 65);
          pdf.circle(x + 11, top + 14, 2, "F");

          pdf.setFillColor(76, 159, 103);
          pdf.circle(x + 17, top + 16, 2, "F");
        }

        const tx = x + 29;
        const tw = width - 33;

        text(title.toUpperCase(), tx, top + 8, {
          size: 6.5,
          color: emerald,
          bold: true,
        });

        const mealName = value(
          record(meal),
          ["name", "meal_name", "title"],
          "Meal not specified"
        );

        text(mealName, tx, top + 16, {
          size: 7.5,
          color: dark,
          bold: true,
          maxWidth: tw,
        });

        const quantity = value(
          record(meal),
          ["quantity", "portion", "serving"],
          "Quantity not specified"
        );

        text(`Portion: ${quantity}`, tx, top + 23, {
          size: 6,
          color: muted,
          maxWidth: tw,
        });

        const calories = value(
          record(meal),
          ["calories", "kcal"],
          "--"
        );

        const protein = value(
          record(meal),
          ["protein", "protein_g"],
          "--"
        );

        text(`${calories} kcal | Protein ${protein} g`, x + 4, top + 33, {
          size: 6.2,
          color: green,
          bold: true,
          maxWidth: width - 8,
        });

        const alternatives = list(meal?.alternatives);

        if (alternatives.length) {
          text(
            `Try: ${alternatives.join(", ")}`,
            x + 4,
            top + 40,
            {
              size: 5.5,
              color: muted,
              maxWidth: width - 8,
            }
          );
        }
      }

      // COVER
      bg();

      pdf.setFillColor(163, 255, 18);
      pdf.roundedRect(M, 17, CW, 70, 5, 5, "F");

      const coverPhoto = photos.cover;

      if (!photo(coverPhoto, W - M - 55, 22, 48, 60)) {
        pdf.setFillColor(30, 30, 30);
        pdf.circle(W - M - 29, 52, 20, "F");
      }

      text("FitLife AI", M + 8, 35, {
        size: 25,
        color: [9, 9, 9],
        bold: true,
      });

      text("YOUR PERSONAL WELLNESS REPORT", M + 8, 46, {
        size: 8.5,
        color: [9, 9, 9],
        bold: true,
      });

      text(
        `Prepared for ${value(profile, ["name", "full_name"])}`,
        M + 8,
        61,
        {
          size: 10,
          color: [9, 9, 9],
          bold: true,
          maxWidth: 85,
        }
      );

      text(`Generated: ${reportDate()}`, M + 8, 72, {
        size: 7,
        color: [9, 9, 9],
      });

      text("POWERED BY FITBYTES.AI", M + 8, 80, {
        size: 7,
        color: [9, 9, 9],
        bold: true,
      });

      y = 99;

      // PERSONAL PROFILE
      section("Your personal profile");

      const goals = list(profile.goals);

      field("Name", value(profile, ["name", "full_name"]));
      field("Age", value(profile, ["age"]));
      field("Gender", value(profile, ["gender"]));
      field("Height", `${value(profile, ["height", "height_cm"])} cm`);
      field(
        "Current weight",
        `${value(profile, ["weight", "current_weight"])} kg`
      );
      field(
        "Activity level",
        value(profile, ["activity_level", "activity"])
      );
      field(
        "Food preference",
        value(profile, ["diet_preference", "diet"])
      );
      field(
        "Wellness goals",
        goals.length ? goals.join(", ") : "Not specified"
      );

      // BODY ANALYSIS
      section(
        "Body analysis",
        "Your body metrics and estimated daily nutrition targets."
      );

      const bmi = Number(value(analysis, ["bmi"], "0"));

      const calories = Number(
        value(
          analysis,
          ["dailyCalories", "daily_calories", "targetCalories"],
          "0"
        )
      );

      const protein = Number(
        value(
          analysis,
          ["protein", "proteinGrams", "protein_grams"],
          "0"
        )
      );

      const water = Number(
        value(
          analysis,
          ["water", "waterIntake", "water_intake"],
          "0"
        )
      );

      const gap = 4;
      const cardWidth = (CW - gap) / 2;

      metricCard(
        M,
        y,
        cardWidth,
        "BMI",
        bmi ? bmi.toFixed(1) : "N/A",
        value(
          analysis,
          ["category", "bmiCategory", "bmi_category"],
          ""
        )
      );

      metricCard(
        M + cardWidth + gap,
        y,
        cardWidth,
        "Daily calorie target",
        calories ? String(calories) : "N/A",
        "kcal"
      );

      y += 30;

      metricCard(
        M,
        y,
        cardWidth,
        "Protein target",
        protein ? String(protein) : "N/A",
        "g"
      );

      metricCard(
        M + cardWidth + gap,
        y,
        cardWidth,
        "Water target",
        water ? String(water) : "N/A",
        "ml"
      );

      y += 31;

      field("BMR", `${value(analysis, ["bmr"])} kcal`);

      field(
        "Maintenance calories",
        `${value(
          analysis,
          ["tdee", "maintenanceCalories", "maintenance_calories"]
        )} kcal`
      );

      field(
        "Carbohydrates",
        `${value(analysis, ["carbs", "carbohydrates"])} g`
      );

      field("Fat", `${value(analysis, ["fat", "fats"])} g`);

      if (calories > 0) {
        section("Daily nutrition breakdown");

        drawBar("Protein", protein, 200, emerald, " g");

        drawBar(
          "Carbohydrates",
          Number(value(analysis, ["carbs", "carbohydrates"], "0")),
          400,
          orange,
          " g"
        );

        drawBar(
          "Fat",
          Number(value(analysis, ["fat", "fats"], "0")),
          120,
          [91, 145, 190],
          " g"
        );
      }

      // DIET PLAN
      section(
        "Your 7-day diet plan",
        "Meal cards include meal photos, portion sizes and nutrition details.",
        photos.food1
      );

      if (!dietDetails || !Array.isArray(dietDetails.weekPlan)) {
        paragraph(
          diet
            ? "A saved diet record was found, but weekly meal details are missing or not in the expected format."
            : "No saved diet plan was found. Open Diet Planner, save your weekly plan, and download this report again.",
          { size: 9, color: orange }
        );
      } else {
        field(
          "Diet type",
          value(
            diet,
            ["diet_type", "dietType"],
            value(profile, ["diet_preference"])
          )
        );

        field(
          "Target calories",
          `${value(
            diet,
            ["target_calories", "targetCalories"],
            calories ? String(calories) : "Not available"
          )} kcal`
        );

        const mealKeys = [
          ["breakfast", "Breakfast"],
          ["lunch", "Lunch"],
          ["snack", "Evening snack"],
          ["dinner", "Dinner"],
        ];

        const foodPhotos = [
          photos.food1,
          photos.food2,
          photos.food3,
          photos.food1,
        ];

        dietDetails.weekPlan.slice(0, 7).forEach(
          (day: any, index: number) => {
            const dayData = record(day);

            const dayName = value(
              dayData,
              ["day", "name", "title"],
              `Day ${index + 1}`
            );

            space(105);
            y += 3;

            pdf.setFillColor(163, 255, 18);
            pdf.roundedRect(M, y, CW, 9, 2, 2, "F");

            text(dayName, M + 4, y + 6, {
              size: 9,
              color: [9, 9, 9],
              bold: true,
            });

            text(`DAY ${index + 1}`, W - M - 4, y + 6, {
              size: 7,
              color: [9, 9, 9],
              bold: true,
            });

            y += 13;

            const colGap = 4;
            const colWidth = (CW - colGap) / 2;

            mealKeys.forEach(([key, title], mealIndex) => {
              const row = Math.floor(mealIndex / 2);
              const col = mealIndex % 2;

              mealCard(
                M + col * (colWidth + colGap),
                y + row * 47,
                colWidth,
                title,
                dayData?.[key],
                foodPhotos[(index + mealIndex) % foodPhotos.length]
              );
            });

            y += 98;
          }
        );
      }

      // WORKOUT
      section(
        "Workout & exercise",
        "Your saved workout records and training activity.",
        photos.gym
      );

      if (!workouts.length) {
        paragraph(
          "No workout records have been saved yet. Add exercises in the Gym section to include them in future reports."
        );
      } else {
        paragraph(
          `Total saved workout records: ${workouts.length}`,
          { bold: true, color: green }
        );

        workouts.slice(0, 25).forEach((workout, index) => {
          const name = value(
            workout,
            ["exercise_name", "exercise", "name"],
            `Exercise ${index + 1}`
          );

          const sets = value(workout, ["sets"], "--");
          const reps = value(workout, ["reps"], "--");
          const date = value(
            workout,
            ["workout_date", "date"],
            "--"
          );

          paragraph(
            `${name} | ${sets} sets x ${reps} reps | ${date}`
          );
        });
      }

      // SKINCARE
      section(
        "Skin care routine",
        "Your saved skin profile and routine information.",
        photos.skin
      );

      field("Skin type", value(skin, ["skin_type"]));

      field(
        "Skin concerns",
        list(skin?.concerns).join(", ") || "Not specified"
      );

      field(
        "Sensitive skin",
        value(skin, ["is_sensitive", "sensitive"])
      );

      field(
        "Sunscreen usage",
        value(skin, ["sunscreen_usage"])
      );

      const skinTasks = list(skin?.completed_tasks);

      paragraph(
        `Completed skincare tasks: ${
          skinTasks.length
            ? skinTasks.join(", ")
            : "No completed tasks saved"
        }`
      );

      // HAIRCARE
      section(
        "Hair care routine",
        "Your saved hair profile and routine information.",
        photos.hair
      );

      field("Hair type", value(hair, ["hair_type"]));
      field("Scalp type", value(hair, ["scalp_type"]));

      field(
        "Hair concerns",
        list(hair?.concerns).join(", ") || "Not specified"
      );

      field(
        "Wash frequency",
        value(hair, ["wash_frequency"])
      );

      field(
        "Heat styling",
        value(hair, ["heat_styling"])
      );

      const hairTasks = list(hair?.completed_tasks);

      paragraph(
        `Completed haircare tasks: ${
          hairTasks.length
            ? hairTasks.join(", ")
            : "No completed tasks saved"
        }`
      );

      // NOTES
      section("Your wellness notes");

      paragraph(
        "Nutrition values are estimates and may vary with ingredients, brands, portion sizes and cooking methods."
      );

      paragraph(
        "Follow a consistent routine, track your progress, stay hydrated and adjust your plan as your needs change."
      );

      paragraph(
        "This report is for general wellness information and is not a substitute for individual medical or dietetic advice."
      );

      // PAGE NUMBERS
      const pageCount = pdf.getNumberOfPages();

      for (let page = 1; page <= pageCount; page++) {
        pdf.setPage(page);

        pdf.setDrawColor(55, 55, 55);
        pdf.line(M, H - 13, W - M, H - 13);

        text(
          "FITLIFE AI | POWERED BY FITBYTES.AI",
          M,
          H - 7,
          {
            size: 6.5,
            color: muted,
            bold: true,
          }
        );

        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(7);
        pdf.setTextColor(...muted);

        pdf.text(
          `Page ${page} of ${pageCount}`,
          W - M,
          H - 7,
          { align: "right" }
        );
      }

      pdf.save(`FitLife-AI-Wellness-Report-${reportDate()}.pdf`);

      setMessage("Your photo-rich wellness PDF has been downloaded!");
    } catch (error) {
      console.error("PDF generation error:", error);

      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to generate PDF report."
      );
    } finally {
      setIsGenerating(false);
    }
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <button
        type="button"
        onClick={downloadReport}
        disabled={isGenerating}
        className="inline-flex items-center gap-2 rounded-xl border border-[#A3FF12]/40 bg-[#141414] px-5 py-3 text-sm font-semibold text-[#A3FF12] shadow-sm transition hover:bg-[#A3FF12]/10 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isGenerating ? (
          <LoaderCircle size={17} className="animate-spin" />
        ) : (
          <FileDown size={17} />
        )}

        {isGenerating
          ? "Generating PDF..."
          : "Download Wellness PDF"}
      </button>

      {message && (
        <p
          className={`text-xs ${
            message.toLowerCase().includes("downloaded")
              ? "text-[#A3FF12]"
              : "text-red-400"
          }`}
        >
          {message}
        </p>
      )}
    </div>
  );
}
