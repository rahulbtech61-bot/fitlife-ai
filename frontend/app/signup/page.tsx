"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import {
  HeartPulse,
  UserRound,
  Mail,
  Lock,
  ArrowRight,
  X,
  Ruler,
  Weight,
  Activity,
  Target,
  CheckCircle2,
} from "lucide-react";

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

const initialProfile: ProfileForm = {
  name: "",
  age: "",
  gender: "",
  height: "",
  weight: "",
  activity: "",
  goals: [],
  diet: "",
};

export default function SignupPage() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [error, setError] = useState("");
  const [profileError, setProfileError] = useState("");
  const [accountCreated, setAccountCreated] = useState(false);

  const [profile, setProfile] = useState<ProfileForm>(initialProfile);

  async function handleSignup(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("http://localhost:5000/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });

      const data = await response.json();

      if (!response.ok || !data.token) {
        throw new Error(data.message || "Account creation failed");
      }

      localStorage.setItem("fitlife-token", data.token);
      localStorage.setItem("fitlife-user", JSON.stringify(data.user || {}));

      setProfile({
        ...initialProfile,
        name: name.trim(),
      });

      setAccountCreated(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  function updateProfile(field: keyof ProfileForm, value: string) {
    setProfile((previous) => ({
      ...previous,
      [field]: value,
    }));
    setProfileError("");
  }

  function toggleGoal(goal: string) {
    setProfile((previous) => ({
      ...previous,
      goals: previous.goals.includes(goal)
        ? previous.goals.filter((item) => item !== goal)
        : [...previous.goals, goal],
    }));
    setProfileError("");
  }

  async function saveProfile(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setProfileError("");

    if (profile.goals.length === 0) {
      setProfileError("Please select at least one wellness goal.");
      return;
    }

    setSavingProfile(true);

    try {
      const response = await apiFetch("/profiles", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: profile.name.trim(),
          age: Number(profile.age),
          gender: profile.gender,
          height: Number(profile.height),
          weight: Number(profile.weight),
          activity_level: profile.activity,
          goals: profile.goals,
          diet_preference: profile.diet,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to save your profile.");
      }

      localStorage.setItem("fitlife-profile", JSON.stringify(profile));

      router.replace("/");
    } catch (err) {
      setProfileError(
        err instanceof Error ? err.message : "Profile save failed. Please try again."
      );
    } finally {
      setSavingProfile(false);
    }
  }

  const inputClass =
    "mt-2 w-full rounded-xl border border-[#292929] bg-[#141414] px-4 py-3 text-sm text-zinc-100 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-50";

  const labelClass = "text-sm font-semibold text-zinc-200";

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#090909] px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border border-[#292929] bg-[#141414] p-8 shadow-xl shadow-slate-200/50 sm:p-10">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#A3FF12] text-white">
            <HeartPulse size={30} />
          </div>

          <h1 className="text-2xl font-bold text-white">
            FitLife <span className="text-[#A3FF12]">AI</span>
          </h1>

          <h2 className="mt-5 text-xl font-bold text-white">
            Create your account
          </h2>

          <p className="mt-2 text-sm text-zinc-400">
            Start your personal wellness journey today.
          </p>
        </div>

        <form onSubmit={handleSignup} className="space-y-4">
          <div>
            <label className={labelClass}>Full name</label>
            <div className="mt-2 flex items-center gap-3 rounded-xl border border-[#292929] px-4 focus-within:border-emerald-500">
              <UserRound size={18} className="text-zinc-500" />
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your name"
                className="w-full py-3 text-sm outline-none"
              />
            </div>
          </div>

          <div>
            <label className={labelClass}>Email address</label>
            <div className="mt-2 flex items-center gap-3 rounded-xl border border-[#292929] px-4 focus-within:border-emerald-500">
              <Mail size={18} className="text-zinc-500" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full py-3 text-sm outline-none"
              />
            </div>
          </div>

          <div>
            <label className={labelClass}>Password</label>
            <div className="mt-2 flex items-center gap-3 rounded-xl border border-[#292929] px-4 focus-within:border-emerald-500">
              <Lock size={18} className="text-zinc-500" />
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="w-full py-3 text-sm outline-none"
              />
            </div>
          </div>

          <div>
            <label className={labelClass}>Confirm password</label>
            <div className="mt-2 flex items-center gap-3 rounded-xl border border-[#292929] px-4 focus-within:border-emerald-500">
              <Lock size={18} className="text-zinc-500" />
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your password"
                className="w-full py-3 text-sm outline-none"
              />
            </div>
          </div>

          {error && (
            <p className="rounded-xl bg-red-50 p-3 text-sm text-red-600">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#A3FF12] py-3.5 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-60"
          >
            {loading ? "Creating account..." : "Create account"}
            {!loading && <ArrowRight size={17} />}
          </button>
        </form>

        <p className="mt-7 text-center text-sm text-zinc-400">
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-[#A3FF12]">
            Login
          </Link>
        </p>
      </div>

      {accountCreated && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:p-6">
          <div className="relative max-h-[94vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-[#141414] p-5 shadow-2xl sm:p-8">
            <div className="mb-6 flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#A3FF12]/15 text-[#A3FF12]">
                <CheckCircle2 size={26} />
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#A3FF12]">
                  Account created successfully
                </p>
                <h2 className="mt-1 text-2xl font-bold text-white">
                  Complete your profile
                </h2>
                <p className="mt-2 text-sm leading-6 text-zinc-400">
                  Tell us a little about yourself so we can prepare your
                  personal wellness plan.
                </p>
              </div>
            </div>

            <form onSubmit={saveProfile} className="space-y-6">
              <section>
                <h3 className="mb-4 flex items-center gap-2 font-bold text-white">
                  <UserRound size={18} className="text-[#A3FF12]" />
                  Personal information
                </h3>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className={labelClass}>Full name</label>
                    <input
                      required
                      className={inputClass}
                      value={profile.name}
                      onChange={(e) => updateProfile("name", e.target.value)}
                      placeholder="Your full name"
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Age</label>
                    <input
                      required
                      type="number"
                      min="18"
                      max="100"
                      className={inputClass}
                      value={profile.age}
                      onChange={(e) => updateProfile("age", e.target.value)}
                      placeholder="e.g. 25"
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Gender</label>
                    <select
                      required
                      className={inputClass}
                      value={profile.gender}
                      onChange={(e) => updateProfile("gender", e.target.value)}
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
                <h3 className="mb-4 flex items-center gap-2 font-bold text-white">
                  <Activity size={18} className="text-[#A3FF12]" />
                  Body measurements
                </h3>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelClass}>
                      <Ruler size={15} className="mr-1 inline" />
                      Height (cm)
                    </label>
                    <input
                      required
                      type="number"
                      min="100"
                      max="250"
                      step="0.1"
                      className={inputClass}
                      value={profile.height}
                      onChange={(e) => updateProfile("height", e.target.value)}
                      placeholder="e.g. 175"
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      <Weight size={15} className="mr-1 inline" />
                      Weight (kg)
                    </label>
                    <input
                      required
                      type="number"
                      min="25"
                      max="350"
                      step="0.1"
                      className={inputClass}
                      value={profile.weight}
                      onChange={(e) => updateProfile("weight", e.target.value)}
                      placeholder="e.g. 75"
                    />
                  </div>
                </div>
              </section>

              <hr className="border-[#292929]" />

              <section>
                <h3 className="mb-4 flex items-center gap-2 font-bold text-white">
                  <Activity size={18} className="text-[#A3FF12]" />
                  Activity level
                </h3>

                <div className="grid gap-3 sm:grid-cols-2">
                  {[
                    ["sedentary", "Sedentary", "Little or no exercise"],
                    ["light", "Lightly active", "Exercise 1–3 days per week"],
                    ["moderate", "Moderately active", "Exercise 3–5 days per week"],
                    ["active", "Very active", "Exercise 6–7 days per week"],
                  ].map(([value, title, description]) => (
                    <label
                      key={value}
                      className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition ${
                        profile.activity === value
                          ? "border-emerald-500 bg-[#A3FF12]/10"
                          : "border-[#292929] hover:border-emerald-300"
                      }`}
                    >
                      <input
                        required
                        type="radio"
                        name="activity"
                        value={value}
                        checked={profile.activity === value}
                        onChange={(e) => updateProfile("activity", e.target.value)}
                        className="mt-1 accent-emerald-600"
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
                <h3 className="mb-2 flex items-center gap-2 font-bold text-white">
                  <Target size={18} className="text-[#A3FF12]" />
                  Your wellness goals
                </h3>
                <p className="mb-4 text-xs text-zinc-400">
                  Select one or more goals.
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
                      className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm font-medium transition ${
                        profile.goals.includes(goal)
                          ? "border-emerald-500 bg-[#A3FF12]/10 text-[#A3FF12]"
                          : "border-[#292929] text-zinc-300 hover:border-emerald-300"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={profile.goals.includes(goal)}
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
                <h3 className="mb-4 font-bold text-white">
                  Food preference
                </h3>

                <div className="grid grid-cols-2 gap-3">
                  {["Vegetarian", "Non-vegetarian", "Eggetarian", "Vegan"].map(
                    (diet) => (
                      <label
                        key={diet}
                        className={`flex cursor-pointer items-center gap-2 rounded-xl border p-3 text-sm font-medium transition ${
                          profile.diet === diet
                            ? "border-emerald-500 bg-[#A3FF12]/10 text-[#A3FF12]"
                            : "border-[#292929] text-zinc-300 hover:border-emerald-300"
                        }`}
                      >
                        <input
                          required
                          type="radio"
                          name="diet"
                          value={diet}
                          checked={profile.diet === diet}
                          onChange={(e) => updateProfile("diet", e.target.value)}
                          className="accent-emerald-600"
                        />
                        {diet}
                      </label>
                    )
                  )}
                </div>
              </section>

              {profileError && (
                <div className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
                  {profileError}
                </div>
              )}

              <button
                type="submit"
                disabled={savingProfile || profile.goals.length === 0}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#A3FF12] px-5 py-4 text-sm font-bold text-white shadow-lg shadow-emerald-600/15 transition hover:bg-[#A3FF12] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {savingProfile ? "Saving your profile..." : "Save profile & continue"}
                {!savingProfile && <ArrowRight size={18} />}
              </button>

              <p className="text-center text-xs text-zinc-500">
                Your details will be saved securely with your FitLife AI account.
              </p>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}


