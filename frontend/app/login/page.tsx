
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { HeartPulse, Mail, Lock, ArrowRight } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const response = await fetch("http://localhost:5000/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok || !data.token) {
        throw new Error(data.message || "Login failed");
      }

      localStorage.setItem("fitlife-token", data.token);
      localStorage.setItem("fitlife-user", JSON.stringify(data.user || {}));

      router.replace("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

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
            Welcome back!
          </h2>
          <p className="mt-2 text-sm text-zinc-400">
            Login to continue your wellness journey.
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="mb-2 block text-sm font-semibold text-zinc-200">
              Email address
            </label>
            <div className="flex items-center gap-3 rounded-xl border border-[#292929] px-4 focus-within:border-emerald-500">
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
            <label className="mb-2 block text-sm font-semibold text-zinc-200">
              Password
            </label>
            <div className="flex items-center gap-3 rounded-xl border border-[#292929] px-4 focus-within:border-emerald-500">
              <Lock size={18} className="text-zinc-500" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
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
            {loading ? "Logging in..." : "Login to FitLife"}
            {!loading && <ArrowRight size={17} />}
          </button>
        </form>

        <p className="mt-7 text-center text-sm text-zinc-400">
          Don't have an account?{" "}
          <Link href="/signup" className="font-semibold text-[#A3FF12]">
            Create account
          </Link>
        </p>
      </div>
    </main>
  );
}


