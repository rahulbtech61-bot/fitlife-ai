
"use client";

import { apiFetch } from "@/lib/api";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  UserRound,
  Ruler,
  Weight,
  CalendarDays,
  Activity,
  Target,
  HeartPulse,
  CheckCircle2,
} from "lucide-react";
import Link from "next/link";

const API_URL = "/profiles";

type ProfileForm = {
  name: string;
  age: string;
  gender: string;
  height: string;
  weight: string;
  activity: string;
  goals: string[];
  diet: string;
};

const initialForm: ProfileForm = {
  name: "",
  age: "",
  gender: "",
  height: "",
  weight: "",
  activity: "",
  goals: [],
  diet: "",
};

export default function ProfilePage() {
  const [form, setForm] = useState<ProfileForm>(initialForm);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadProfile() {
      try {
        const response = await apiFetch(API_URL);

        if (response.status === 404) {
          const localProfile = localStorage.getItem("fitlife-profile");

          if (localProfile) {
            setForm({
              ...initialForm,
              ...JSON.parse(localProfile),
            });
          }
          return;
        }

        if (!response.ok) {
          throw new Error("Unable to load profile");
        }

        const data = await response.json();
        const profile = data.profile;

        if (!profile) {
          throw new Error("Profile data not found");
        }

        setForm({
          name: profile.name || "",
          age: String(profile.age || ""),
          gender: profile.gender || "",
          height: String(profile.height || ""),
          weight: String(profile.weight || ""),
          activity: profile.activity_level || "",
          goals: Array.isArray(profile.goals) ? profile.goals : [],
          diet: profile.diet_preference || "",
        });
      } catch (err) {
        console.error(err);
        setError("Profile load nahi hua. Backend check karo.");
      } finally {
        setLoading(false);
      }
    }

    void loadProfile();
  }, []);

  function updateField(field: string, value: string) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
    setSaved(false);
    setError("");
  }

  function toggleGoal(goal: string) {
    setForm((previous) => ({
      ...previous,
      goals: previous.goals.includes(goal)
        ? previous.goals.filter((item) => item !== goal)
        : [...previous.goals, goal],
    }));
    setSaved(false);
  }

  async function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setSaved(false);
    setError("");

    try {
      const response = await apiFetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: form.name,
          age: Number(form.age),
          gender: form.gender,
          height: Number(form.height),
          weight: Number(form.weight),
          activity_level: form.activity,
          goals: form.goals,
          diet_preference: form.diet,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Profile save nahi hua");
      }

      localStorage.setItem("fitlife-profile", JSON.stringify(form));
      setSaved(true);
    } catch (err) {
      console.error(err);
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setSaving(false);
    }
  }

  const inputClass =
    "mt-2 w-full rounded-xl border border-[#292929] bg-[#141414] px-4 py-3 text-sm text-zinc-100 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-50";

  const labelClass = "text-sm font-semibold text-zinc-200";

  return (
    <main className="min-h-screen bg-[#090909] px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/"
          className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-zinc-400 hover:text-[#A3FF12]"
        >
          <ArrowLeft size={17} />
          Back to dashboard
        </Link>

        <div className="mb-8">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#A3FF12]/15 text-[#A3FF12]">
            <HeartPulse size={25} />
          </div>

          <p className="text-sm font-semibold text-[#A3FF12]">
            LET&apos;S GET TO KNOW YOU
          </p>

          <h1 className="mt-2 text-3xl font-bold tracking-tight text-white">
            Create your wellness profile
          </h1>

          <p className="mt-3 text-sm leading-6 text-zinc-400">
            Enter your details to help us prepare your personal wellness plan.
          </p>
        </div>

        {loading ? (
          <div className="rounded-3xl border border-[#292929] bg-[#141414] p-8 text-center text-sm text-zinc-400 shadow-sm">
            Loading your profile...
          </div>
        ) : (
          <form
            onSubmit={saveProfile}
            className="space-y-7 rounded-3xl border border-[#292929] bg-[#141414] p-5 shadow-sm sm:p-8"
          >
            <section>
              <h2 className="mb-5 flex items-center gap-2 font-bold text-white">
                <UserRound size={19} className="text-[#A3FF12]" />
                Personal information
              </h2>

              <div className="grid gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className={labelClass}>Full name</label>
                  <input
                    required
                    className={inputClass}
                    placeholder="Enter your name"
                    value={form.name}
                    onChange={(e) => updateField("name", e.target.value)}
                  />
                </div>

                <div>
                  <label className={labelClass}>Age (years)</label>
                  <input
                    required
                    type="number"
                    min="18"
                    max="100"
                    className={inputClass}
                    placeholder="e.g. 25"
                    value={form.age}
                    onChange={(e) => updateField("age", e.target.value)}
                  />
                  <p className="mt-1 text-xs text-zinc-500">
                    This initial version is for adults aged 18+
                  </p>
                </div>

                <div>
                  <label className={labelClass}>Gender</label>
                  <select
                    required
                    className={inputClass}
                    value={form.gender}
                    onChange={(e) => updateField("gender", e.target.value)}
                  >
                    <option value="">Select gender</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>
            </section>

            <hr className="border-[#292929]" />

            <section>
              <h2 className="mb-5 flex items-center gap-2 font-bold text-white">
                <Activity size={19} className="text-[#A3FF12]" />
                Body measurements
              </h2>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>
                    <Ruler className="mr-1 inline" size={16} />
                    Height (cm)
                  </label>
                  <input
                    required
                    type="number"
                    min="100"
                    max="250"
                    step="0.1"
                    className={inputClass}
                    placeholder="e.g. 175"
                    value={form.height}
                    onChange={(e) => updateField("height", e.target.value)}
                  />
                </div>

                <div>
                  <label className={labelClass}>
                    <Weight className="mr-1 inline" size={16} />
                    Weight (kg)
                  </label>
                  <input
                    required
                    type="number"
                    min="25"
                    max="350"
                    step="0.1"
                    className={inputClass}
                    placeholder="e.g. 75"
                    value={form.weight}
                    onChange={(e) => updateField("weight", e.target.value)}
                  />
                </div>
              </div>
            </section>

            <hr className="border-[#292929]" />

            <section>
              <h2 className="mb-5 flex items-center gap-2 font-bold text-white">
                <CalendarDays size={19} className="text-[#A3FF12]" />
                Activity level
              </h2>

              <div className="space-y-3">
                {[
                  ["sedentary", "Sedentary", "Little or no exercise"],
                  ["light", "Lightly active", "Exercise 1–3 days per week"],
                  ["moderate", "Moderately active", "Exercise 3–5 days per week"],
                  ["active", "Very active", "Exercise 6–7 days per week"],
                ].map(([value, title, description]) => (
                  <label
                    key={value}
                    className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition ${
                      form.activity === value
                        ? "border-emerald-500 bg-[#A3FF12]/10"
                        : "border-[#292929] hover:border-emerald-300"
                    }`}
                  >
                    <input
                      type="radio"
                      name="activity"
                      required
                      value={value}
                      checked={form.activity === value}
                      onChange={(e) => updateField("activity", e.target.value)}
                      className="accent-emerald-600"
                    />
                    <span>
                      <span className="block text-sm font-semibold text-zinc-100">
                        {title}
                      </span>
                      <span className="mt-1 block text-xs text-zinc-400">
                        {description}
                      </span>
                    </span>
                  </label>
                ))}
              </div>
            </section>

            <hr className="border-[#292929]" />

            <section>
              <h2 className="mb-2 flex items-center gap-2 font-bold text-white">
                <Target size={19} className="text-[#A3FF12]" />
                Your wellness goals
              </h2>

              <p className="mb-4 text-xs text-zinc-400">
                You can select more than one.
              </p>

              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  "Weight loss",
                  "Weight gain",
                  "Maintain weight",
                  "Fitness & strength",
                  "Skin care",
                  "Hair care",
                ].map((goal) => (
                  <label
                    key={goal}
                    className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 text-sm font-medium transition ${
                      form.goals.includes(goal)
                        ? "border-emerald-500 bg-[#A3FF12]/10 text-[#A3FF12]"
                        : "border-[#292929] text-zinc-300 hover:border-emerald-300"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={form.goals.includes(goal)}
                      onChange={() => toggleGoal(goal)}
                      className="h-4 w-4 accent-emerald-600"
                    />
                    {goal}
                  </label>
                ))}
              </div>
            </section>

            <hr className="border-[#292929]" />

            <section>
              <h2 className="mb-4 font-bold text-white">
                Food preference
              </h2>

              <div className="grid gap-3 sm:grid-cols-2">
                {["Vegetarian", "Non-vegetarian", "Eggetarian", "Vegan"].map(
                  (diet) => (
                    <label
                      key={diet}
                      className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 text-sm font-medium transition ${
                        form.diet === diet
                          ? "border-emerald-500 bg-[#A3FF12]/10 text-[#A3FF12]"
                          : "border-[#292929] text-zinc-300 hover:border-emerald-300"
                      }`}
                    >
                      <input
                        type="radio"
                        name="diet"
                        required
                        value={diet}
                        checked={form.diet === diet}
                        onChange={(e) => updateField("diet", e.target.value)}
                        className="accent-emerald-600"
                      />
                      {diet}
                    </label>
                  )
                )}
              </div>
            </section>

            <button
              type="submit"
              disabled={form.goals.length === 0 || saving}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#A3FF12] px-5 py-4 text-sm font-bold text-black shadow-lg shadow-emerald-600/15 transition hover:bg-[#8de000] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? "Saving profile..." : "Save my profile"}
              {!saving && <ArrowRight size={18} />}
            </button>

            {saved && (
              <div className="flex items-center gap-2 rounded-xl bg-[#A3FF12]/10 p-4 text-sm font-medium text-[#A3FF12]">
                <CheckCircle2 size={19} />
                Profile saved successfully in MySQL!
              </div>
            )}

            {error && (
              <div className="rounded-xl bg-red-50 p-4 text-sm font-medium text-red-700">
                {error}
              </div>
            )}
          </form>
        )}

        <p className="mt-5 text-center text-xs leading-5 text-zinc-500">
          Your profile is saved in your database. This is wellness guidance,
          not a medical diagnosis.
        </p>
      </div>
    </main>
  );
}
