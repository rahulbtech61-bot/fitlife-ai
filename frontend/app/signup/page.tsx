"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  HeartPulse,
  Lock,
  Mail,
  Ruler,
  ShieldCheck,
  Target,
  UserRound,
  Weight,
} from "lucide-react";

const API = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"
).replace(/\/$/, "");

const GOALS = [
  "Weight loss",
  "Muscle gain",
  "Fitness & strength",
  "Weight gain",
  "Skin care",
  "Hair care",
  "General wellness",
];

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

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return "Something went wrong. Please try again.";
}

export default function SignupPage() {
  const router = useRouter();

  // Signup form
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Password visibility
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // OTP
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [resendingOtp, setResendingOtp] = useState(false);

  // Account and profile
  const [accountCreated, setAccountCreated] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  const [profile, setProfile] = useState<ProfileForm>({
    name: "",
    age: "",
    gender: "male",
    height: "",
    weight: "",
    activity: "moderately_active",
    goals: ["Weight loss"],
    diet: "Vegetarian",
  });

  // Messages
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const updateProfile = (
    field: keyof ProfileForm,
    value: string | string[]
  ) => {
    setProfile((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const toggleGoal = (goal: string) => {
    setProfile((previous) => {
      const alreadySelected = previous.goals.includes(goal);

      return {
        ...previous,
        goals: alreadySelected
          ? previous.goals.filter((item) => item !== goal)
          : [...previous.goals, goal],
      };
    });
  };

  // Reset OTP screen and return to signup form
  const changeEmail = () => {
    setOtpSent(false);
    setOtp("");
    setError("");
    setNotice("");

    setPassword("");
    setConfirmPassword("");

    setShowPassword(false);
    setShowConfirmPassword(false);
  };

  // Create account and send OTP
  const handleSignup = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setError("");
    setNotice("");

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanName || !cleanEmail || !password || !confirmPassword) {
      setError("Please fill in all fields.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setSendingOtp(true);

      const response = await fetch(`${API}/auth/signup`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: cleanName,
          email: cleanEmail,
          password,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || "Unable to create account.");
      }

      setName(cleanName);
      setEmail(cleanEmail);
      setOtp("");
      setOtpSent(true);

      setNotice(
        data.message ||
          "Verification code sent successfully. Please check your email."
      );
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSendingOtp(false);
    }
  };

  // Verify OTP
  const handleVerifyOtp = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setError("");
    setNotice("");

    if (!/^\d{6}$/.test(otp)) {
      setError("Please enter the complete 6-digit OTP.");
      return;
    }

    try {
      setVerifyingOtp(true);

      const response = await fetch(`${API}/auth/verify-otp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          otp,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || "OTP verification failed.");
      }

      if (!data.token) {
        throw new Error(
          "OTP verified, but login token was not received. Please check the backend response."
        );
      }

      // Save login session
      localStorage.setItem("fitlife-token", data.token);

      if (data.user) {
        localStorage.setItem("fitlife-user", JSON.stringify(data.user));
      }

      // Show congratulations and profile form
      setProfile((previous) => ({
        ...previous,
        name: name.trim(),
      }));

      setOtpSent(false);
      setOtp("");
      setAccountCreated(true);
      setError("");
      setNotice("");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setVerifyingOtp(false);
    }
  };

  // Resend OTP
  const handleResendOtp = async () => {
    setError("");
    setNotice("");

    try {
      setResendingOtp(true);

      const response = await fetch(`${API}/auth/resend-otp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || "Unable to resend OTP.");
      }

      setOtp("");
      setNotice(data.message || "A new OTP has been sent to your email.");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setResendingOtp(false);
    }
  };

  // Save profile details
  const handleSaveProfile = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    setError("");
    setNotice("");

    const age = Number(profile.age);
    const height = Number(profile.height);
    const weight = Number(profile.weight);

    if (!profile.name.trim()) {
      setError("Please enter your name.");
      return;
    }

    if (!Number.isFinite(age) || age < 18 || age > 100) {
      setError("Age must be between 18 and 100.");
      return;
    }

    if (!Number.isFinite(height) || height < 100 || height > 250) {
      setError("Height must be between 100 and 250 cm.");
      return;
    }

    if (!Number.isFinite(weight) || weight < 25 || weight > 350) {
      setError("Weight must be between 25 and 350 kg.");
      return;
    }

    if (profile.goals.length === 0) {
      setError("Please select at least one fitness goal.");
      return;
    }

    try {
      setSavingProfile(true);

      const payload = {
        name: profile.name.trim(),
        age,
        gender: profile.gender,
        height,
        weight,
        activity: profile.activity,
        goals: profile.goals,
        diet: profile.diet,
      };

      await apiFetch("/profiles", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      localStorage.setItem("fitlife-profile", JSON.stringify(payload));

      setNotice("Profile saved successfully!");

      router.replace("/");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#090909] px-4 py-8 text-white sm:px-6">
      <div className="mx-auto flex min-h-[90vh] w-full max-w-2xl items-center justify-center">
        <div className="w-full">
          {/* Logo */}
          <div className="mb-7 text-center">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#A3FF12] text-black">
              <HeartPulse size={30} strokeWidth={2.5} />
            </div>

            <h1 className="text-3xl font-black tracking-tight">
              FitLife <span className="text-[#A3FF12]">AI</span>
            </h1>

            <p className="mt-1 text-xs font-semibold tracking-[0.25em] text-zinc-500">
              POWERED BY FITBYTES.AI
            </p>
          </div>

          <div className="rounded-3xl border border-zinc-800 bg-[#141414] p-5 shadow-2xl sm:p-8">
            {/* Congratulations and Profile Form */}
            {accountCreated ? (
              <div>
                <div className="mb-7 text-center">
                  <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-[#A3FF12]/30 bg-[#A3FF12]/10">
                    <CheckCircle2
                      size={36}
                      className="text-[#A3FF12]"
                    />
                  </div>

                  <h2 className="text-2xl font-bold">
                    Congratulations!
                  </h2>

                  <p className="mt-2 text-sm text-[#A3FF12]">
                    Your email has been verified successfully.
                  </p>

                  <p className="mt-2 text-sm text-zinc-400">
                    Your account is ready. Complete your profile to get
                    your personalised wellness plan.
                  </p>
                </div>

                <div className="mb-6 border-t border-zinc-800 pt-6">
                  <h3 className="mb-1 text-lg font-bold">
                    Complete Your Profile
                  </h3>
                  <p className="text-sm text-zinc-500">
                    Enter your details to calculate your fitness goals.
                  </p>
                </div>

                <form onSubmit={handleSaveProfile} className="space-y-5">
                  {/* Name */}
                  <div>
                    <label className="mb-2 block text-sm font-medium text-zinc-300">
                      Full Name
                    </label>

                    <div className="relative">
                      <UserRound
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500"
                        size={19}
                      />
                      <input
                        type="text"
                        value={profile.name}
                        onChange={(e) =>
                          updateProfile("name", e.target.value)
                        }
                        required
                        placeholder="Enter your full name"
                        className="w-full rounded-xl border border-zinc-700 bg-[#090909] py-3 pl-12 pr-4 text-sm outline-none transition focus:border-[#A3FF12]"
                      />
                    </div>
                  </div>

                  {/* Age and Gender */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-2 block text-sm font-medium text-zinc-300">
                        Age
                      </label>
                      <input
                        type="number"
                        min="18"
                        max="100"
                        value={profile.age}
                        onChange={(e) =>
                          updateProfile("age", e.target.value)
                        }
                        required
                        placeholder="Your age"
                        className="w-full rounded-xl border border-zinc-700 bg-[#090909] px-4 py-3 text-sm outline-none focus:border-[#A3FF12]"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-medium text-zinc-300">
                        Gender
                      </label>
                      <select
                        value={profile.gender}
                        onChange={(e) =>
                          updateProfile("gender", e.target.value)
                        }
                        className="w-full rounded-xl border border-zinc-700 bg-[#090909] px-4 py-3 text-sm outline-none focus:border-[#A3FF12]"
                      >
                        <option value="male">Male</option>
                        <option value="female">Female</option>
                        <option value="other">Other</option>
                      </select>
                    </div>
                  </div>

                  {/* Height and Weight */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-2 flex items-center gap-2 text-sm font-medium text-zinc-300">
                        <Ruler size={16} className="text-[#A3FF12]" />
                        Height (cm)
                      </label>
                      <input
                        type="number"
                        min="100"
                        max="250"
                        value={profile.height}
                        onChange={(e) =>
                          updateProfile("height", e.target.value)
                        }
                        required
                        placeholder="e.g. 175"
                        className="w-full rounded-xl border border-zinc-700 bg-[#090909] px-4 py-3 text-sm outline-none focus:border-[#A3FF12]"
                      />
                    </div>

                    <div>
                      <label className="mb-2 flex items-center gap-2 text-sm font-medium text-zinc-300">
                        <Weight size={16} className="text-[#A3FF12]" />
                        Weight (kg)
                      </label>
                      <input
                        type="number"
                        min="25"
                        max="350"
                        step="0.1"
                        value={profile.weight}
                        onChange={(e) =>
                          updateProfile("weight", e.target.value)
                        }
                        required
                        placeholder="e.g. 75"
                        className="w-full rounded-xl border border-zinc-700 bg-[#090909] px-4 py-3 text-sm outline-none focus:border-[#A3FF12]"
                      />
                    </div>
                  </div>

                  {/* Activity */}
                  <div>
                    <label className="mb-2 flex items-center gap-2 text-sm font-medium text-zinc-300">
                      <Activity size={16} className="text-[#A3FF12]" />
                      Activity Level
                    </label>

                    <select
                      value={profile.activity}
                      onChange={(e) =>
                        updateProfile("activity", e.target.value)
                      }
                      className="w-full rounded-xl border border-zinc-700 bg-[#090909] px-4 py-3 text-sm outline-none focus:border-[#A3FF12]"
                    >
                      <option value="sedentary">
                        Sedentary (little or no exercise)
                      </option>
                      <option value="light">
                        Lightly Active (1–3 days/week)
                      </option>
                      <option value="moderately_active">
                        Moderately Active (3–5 days/week)
                      </option>
                      <option value="active">
                        Very Active (6–7 days/week)
                      </option>
                      <option value="very_active">
                        Extra Active (intense daily exercise)
                      </option>
                    </select>
                  </div>

                  {/* Diet */}
                  <div>
                    <label className="mb-2 block text-sm font-medium text-zinc-300">
                      Diet Preference
                    </label>

                    <select
                      value={profile.diet}
                      onChange={(e) =>
                        updateProfile("diet", e.target.value)
                      }
                      className="w-full rounded-xl border border-zinc-700 bg-[#090909] px-4 py-3 text-sm outline-none focus:border-[#A3FF12]"
                    >
                      <option value="Vegetarian">Vegetarian</option>
                      <option value="Non-vegetarian">
                        Non-vegetarian
                      </option>
                      <option value="Eggetarian">Eggetarian</option>
                    </select>
                  </div>

                  {/* Goals */}
                  <div>
                    <label className="mb-3 flex items-center gap-2 text-sm font-medium text-zinc-300">
                      <Target size={17} className="text-[#A3FF12]" />
                      Your Goals
                    </label>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {GOALS.map((goal) => {
                        const selected = profile.goals.includes(goal);

                        return (
                          <button
                            key={goal}
                            type="button"
                            onClick={() => toggleGoal(goal)}
                            className={`flex items-center gap-2 rounded-xl border px-3 py-3 text-left text-sm transition ${
                              selected
                                ? "border-[#A3FF12] bg-[#A3FF12]/10 text-[#A3FF12]"
                                : "border-zinc-700 bg-[#090909] text-zinc-400 hover:border-zinc-500"
                            }`}
                          >
                            <span
                              className={`flex h-4 w-4 items-center justify-center rounded border ${
                                selected
                                  ? "border-[#A3FF12] bg-[#A3FF12] text-black"
                                  : "border-zinc-600"
                              }`}
                            >
                              {selected && <CheckCircle2 size={13} />}
                            </span>
                            {goal}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {error && (
                    <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
                      {error}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#A3FF12] py-3.5 font-bold text-black transition hover:bg-[#b5ff45] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {savingProfile
                      ? "Saving Profile..."
                      : "Save Profile & Continue"}
                    {!savingProfile && <ArrowRight size={19} />}
                  </button>
                </form>
              </div>
            ) : otpSent ? (
              /* OTP Verification Screen */
              <div>
                <button
                  type="button"
                  onClick={changeEmail}
                  className="mb-6 flex items-center gap-2 text-sm text-zinc-400 transition hover:text-[#A3FF12]"
                >
                  <ArrowLeft size={17} />
                  Change email or signup details
                </button>

                <div className="mb-7 text-center">
                  <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-[#A3FF12]/30 bg-[#A3FF12]/10">
                    <Mail size={30} className="text-[#A3FF12]" />
                  </div>

                  <h2 className="text-2xl font-bold">
                    Verify Your Email
                  </h2>

                  <p className="mt-2 text-sm text-zinc-400">
                    We have sent a 6-digit verification code to
                  </p>

                  <p className="mt-1 break-all font-semibold text-[#A3FF12]">
                    {email}
                  </p>
                </div>

                <form onSubmit={handleVerifyOtp} className="space-y-5">
                  <div>
                    <label className="mb-2 block text-sm font-medium text-zinc-300">
                      Enter 6-digit OTP
                    </label>

                    <input
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      value={otp}
                      onChange={(e) =>
                        setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                      }
                      placeholder="000000"
                      required
                      className="w-full rounded-xl border border-zinc-700 bg-[#090909] px-4 py-4 text-center text-2xl font-bold tracking-[0.6em] text-[#A3FF12] outline-none transition focus:border-[#A3FF12]"
                    />
                  </div>

                  {error && (
                    <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
                      {error}
                    </div>
                  )}

                  {notice && (
                    <div className="rounded-xl border border-[#A3FF12]/20 bg-[#A3FF12]/10 px-4 py-3 text-sm text-[#A3FF12]">
                      {notice}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={verifyingOtp || otp.length !== 6}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#A3FF12] py-3.5 font-bold text-black transition hover:bg-[#b5ff45] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {verifyingOtp ? "Verifying..." : "Verify Email"}
                    {!verifyingOtp && <ShieldCheck size={19} />}
                  </button>
                </form>

                <div className="mt-6 text-center">
                  <p className="mb-2 text-sm text-zinc-500">
                    Didn't receive the code?
                  </p>

                  <button
                    type="button"
                    onClick={handleResendOtp}
                    disabled={resendingOtp}
                    className="text-sm font-semibold text-[#A3FF12] transition hover:text-white disabled:opacity-50"
                  >
                    {resendingOtp ? "Sending..." : "Resend OTP"}
                  </button>
                </div>
              </div>
            ) : (
              /* Signup Screen */
              <div>
                <div className="mb-7 text-center">
                  <h2 className="text-2xl font-bold">Create Account</h2>
                  <p className="mt-2 text-sm text-zinc-400">
                    Start your personal fitness and wellness journey.
                  </p>
                </div>

                <form onSubmit={handleSignup} className="space-y-5">
                  {/* Name */}
                  <div>
                    <label className="mb-2 block text-sm font-medium text-zinc-300">
                      Full Name
                    </label>

                    <div className="relative">
                      <UserRound
                        size={19}
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500"
                      />
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Enter your full name"
                        autoComplete="name"
                        required
                        className="w-full rounded-xl border border-zinc-700 bg-[#090909] py-3 pl-12 pr-4 text-sm outline-none transition focus:border-[#A3FF12]"
                      />
                    </div>
                  </div>

                  {/* Email */}
                  <div>
                    <label className="mb-2 block text-sm font-medium text-zinc-300">
                      Email Address
                    </label>

                    <div className="relative">
                      <Mail
                        size={19}
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500"
                      />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Enter your email address"
                        autoComplete="email"
                        required
                        className="w-full rounded-xl border border-zinc-700 bg-[#090909] py-3 pl-12 pr-4 text-sm outline-none transition focus:border-[#A3FF12]"
                      />
                    </div>
                  </div>

                  {/* Password */}
                  <div>
                    <label className="mb-2 block text-sm font-medium text-zinc-300">
                      Password
                    </label>

                    <div className="relative">
                      <Lock
                        size={19}
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500"
                      />
                      <input
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Create a password"
                        autoComplete="new-password"
                        required
                        className="w-full rounded-xl border border-zinc-700 bg-[#090909] py-3 pl-12 pr-12 text-sm outline-none transition focus:border-[#A3FF12]"
                      />

                      <button
                        type="button"
                        onClick={() => setShowPassword((value) => !value)}
                        aria-label={
                          showPassword ? "Hide password" : "Show password"
                        }
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-[#A3FF12]"
                      >
                        {showPassword ? (
                          <EyeOff size={19} />
                        ) : (
                          <Eye size={19} />
                        )}
                      </button>
                    </div>

                    <p className="mt-2 text-xs text-zinc-500">
                      Use at least 8 characters.
                    </p>
                  </div>

                  {/* Confirm Password */}
                  <div>
                    <label className="mb-2 block text-sm font-medium text-zinc-300">
                      Confirm Password
                    </label>

                    <div className="relative">
                      <Lock
                        size={19}
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500"
                      />
                      <input
                        type={showConfirmPassword ? "text" : "password"}
                        value={confirmPassword}
                        onChange={(e) =>
                          setConfirmPassword(e.target.value)
                        }
                        placeholder="Confirm your password"
                        autoComplete="new-password"
                        required
                        className="w-full rounded-xl border border-zinc-700 bg-[#090909] py-3 pl-12 pr-12 text-sm outline-none transition focus:border-[#A3FF12]"
                      />

                      <button
                        type="button"
                        onClick={() =>
                          setShowConfirmPassword((value) => !value)
                        }
                        aria-label={
                          showConfirmPassword
                            ? "Hide confirm password"
                            : "Show confirm password"
                        }
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-[#A3FF12]"
                      >
                        {showConfirmPassword ? (
                          <EyeOff size={19} />
                        ) : (
                          <Eye size={19} />
                        )}
                      </button>
                    </div>
                  </div>

                  {error && (
                    <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
                      {error}
                    </div>
                  )}

                  {notice && (
                    <div className="rounded-xl border border-[#A3FF12]/20 bg-[#A3FF12]/10 px-4 py-3 text-sm text-[#A3FF12]">
                      {notice}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={sendingOtp}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#A3FF12] py-3.5 font-bold text-black transition hover:bg-[#b5ff45] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {sendingOtp ? "Sending Verification Code..." : "Create Account"}
                    {!sendingOtp && <ArrowRight size={19} />}
                  </button>
                </form>
              </div>
            )}
          </div>

          {/* Login link */}
          {!accountCreated && (
            <p className="mt-6 text-center text-sm text-zinc-500">
              Already have an account?{" "}
              <a
                href="/login"
                className="font-semibold text-[#A3FF12] transition hover:text-white"
              >
                Login
              </a>
            </p>
          )}

          <p className="mt-7 text-center text-xs text-zinc-600">
            © 2026 FitLife AI. All rights reserved.
          </p>
        </div>
      </div>
    </main>
  );
}