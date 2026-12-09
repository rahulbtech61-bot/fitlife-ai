
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  HeartPulse, Mail, Lock, ArrowRight, ShieldCheck, Eye, EyeOff,
  CheckCircle2,
} from "lucide-react";

const API = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"
).replace(/\/$/, "");

export default function ForgotPasswordPage() {
  const router = useRouter();

  const [step, setStep] = useState(1);
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function sendOtp(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(`${API}/auth/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to send OTP.");
      }

      setStep(2);
      setMessage("If your email is registered, a reset OTP has been sent.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  async function verifyOtp(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(`${API}/auth/verify-reset-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), otp }),
      });

      const data = await response.json();

      if (!response.ok || !data.success || !data.resetToken) {
        throw new Error(data.message || "OTP verification failed.");
      }

      setResetToken(data.resetToken);
      setStep(3);
      setMessage("Email verified. Create your new password.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Verification failed.");
    } finally {
      setLoading(false);
    }
  }

  async function resetPassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setMessage("");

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
      const response = await fetch(`${API}/auth/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resetToken,
          newPassword: password,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to reset password.");
      }

      setMessage("Password changed successfully! Redirecting to login...");
      setTimeout(() => router.replace("/login"), 1800);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Password reset failed.");
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "w-full bg-transparent py-3 text-sm text-white outline-none";

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#090909] px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border border-[#292929] bg-[#141414] p-8 shadow-xl sm:p-10">

        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#A3FF12] text-black">
            <HeartPulse size={30} />
          </div>

          <h1 className="text-2xl font-bold text-white">
            FitLife <span className="text-[#A3FF12]">AI</span>
          </h1>

          <h2 className="mt-5 text-xl font-bold text-white">
            {step === 1 && "Forgot Password?"}
            {step === 2 && "Verify Reset OTP"}
            {step === 3 && "Create New Password"}
          </h2>

          <p className="mt-2 text-sm text-zinc-400">
            {step === 1 && "Enter your registered email address."}
            {step === 2 && `Enter the 6-digit code sent to ${email}.`}
            {step === 3 && "Choose a strong new password for your account."}
          </p>
        </div>

        {step === 1 && (
          <form onSubmit={sendOtp} className="space-y-5">
            <label className="block text-sm font-semibold text-zinc-200">
              Email address
              <div className="mt-2 flex items-center gap-3 rounded-xl border border-[#292929] px-4 focus-within:border-[#A3FF12]">
                <Mail size={18} className="text-zinc-500" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={inputClass}
                />
              </div>
            </label>

            <button
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#A3FF12] py-3.5 text-sm font-bold text-black disabled:opacity-50"
            >
              {loading ? "Sending OTP..." : "Send Reset OTP"}
              {!loading && <ArrowRight size={17} />}
            </button>
          </form>
        )}

        {step === 2 && (
          <form onSubmit={verifyOtp} className="space-y-5">
            <div className="flex justify-center">
              <ShieldCheck size={42} className="text-[#A3FF12]" />
            </div>

            <label className="block text-sm font-semibold text-zinc-200">
              6-digit OTP
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                required
                value={otp}
                onChange={(e) =>
                  setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
                placeholder="Enter OTP"
                className="mt-2 w-full rounded-xl border border-[#292929] bg-[#090909] px-4 py-4 text-center text-2xl font-bold tracking-[0.5em] text-[#A3FF12] outline-none focus:border-[#A3FF12]"
              />
            </label>

            <button
              disabled={loading || otp.length !== 6}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#A3FF12] py-3.5 text-sm font-bold text-black disabled:opacity-50"
            >
              {loading ? "Verifying..." : "Verify OTP"}
              {!loading && <CheckCircle2 size={17} />}
            </button>
          </form>
        )}

        {step === 3 && (
          <form onSubmit={resetPassword} className="space-y-5">
            <div>
              <label className="text-sm font-semibold text-zinc-200">
                New password
              </label>
              <div className="mt-2 flex items-center gap-3 rounded-xl border border-[#292929] px-4 focus-within:border-[#A3FF12]">
                <Lock size={18} className="text-zinc-500" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className={inputClass}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-zinc-400 hover:text-[#A3FF12]"
                >
                  {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
            </div>

            <div>
              <label className="text-sm font-semibold text-zinc-200">
                Confirm new password
              </label>
              <div className="mt-2 flex items-center gap-3 rounded-xl border border-[#292929] px-4 focus-within:border-[#A3FF12]">
                <Lock size={18} className="text-zinc-500" />
                <input
                  type={showConfirm ? "text" : "password"}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className={inputClass}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm(!showConfirm)}
                  className="text-zinc-400 hover:text-[#A3FF12]"
                >
                  {showConfirm ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
            </div>

            <button
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#A3FF12] py-3.5 text-sm font-bold text-black disabled:opacity-50"
            >
              {loading ? "Updating password..." : "Reset Password"}
              {!loading && <ArrowRight size={17} />}
            </button>
          </form>
        )}

        {error && (
          <p className="mt-4 rounded-xl bg-red-950/50 p-3 text-sm text-red-300">
            {error}
          </p>
        )}

        {message && (
          <p className="mt-4 rounded-xl bg-[#A3FF12]/10 p-3 text-sm text-[#A3FF12]">
            {message}
          </p>
        )}

        <p className="mt-7 text-center text-sm text-zinc-400">
          Remember your password?{" "}
          <Link href="/login" className="font-semibold text-[#A3FF12]">
            Back to Login
          </Link>
        </p>
      </div>
    </main>
  );
}
