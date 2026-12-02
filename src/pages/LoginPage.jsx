import { useState } from "react";
import { apiRequest } from "../api";

export default function LoginPage({ notice, onLogin, onShowRegister }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    setIsSubmitting(true);
    setError("");

    try {
      const result = await apiRequest("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: email.trim(), password }),
      });
      onLogin(result);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#fff] px-4 py-10 font-rubik text-ink dark:bg-[#05070a] dark:text-white">
      <section className="w-full max-w-md rounded-3xl border border-gray-200 bg-white p-7 shadow-xl dark:border-white/[0.08] dark:bg-dark-card sm:p-9">
        <p className="text-xs font-semibold tracking-[0.2em] text-brand-pink">ENJOINT</p>
        <h1 className="mt-4 text-2xl font-bold">Welcome back</h1>
        <p className="mt-2 text-sm text-gray-500 dark:text-white/60">
          Sign in to continue to your events.
        </p>

        {notice && (
          <p className="mt-5 rounded-xl bg-emerald-500/10 p-3 text-xs text-emerald-700 dark:text-emerald-300">
            {notice}
          </p>
        )}
        {error && (
          <p className="mt-5 rounded-xl bg-red-500/10 p-3 text-xs text-red-600 dark:text-red-300" role="alert">
            {error}
          </p>
        )}

        <form className="mt-6 grid gap-4" onSubmit={handleSubmit}>
          <label className="grid gap-1.5 text-xs font-medium">
            Email
            <input
              autoComplete="email"
              className="h-11 rounded-xl border border-gray-200 bg-gray-50 px-3 text-sm outline-none focus:border-brand-pink dark:border-white/10 dark:bg-[#1b222c]"
              onChange={(event) => setEmail(event.target.value)}
              required
              type="email"
              value={email}
            />
          </label>
          <label className="grid gap-1.5 text-xs font-medium">
            Password
            <input
              autoComplete="current-password"
              className="h-11 rounded-xl border border-gray-200 bg-gray-50 px-3 text-sm outline-none focus:border-brand-pink dark:border-white/10 dark:bg-[#1b222c]"
              onChange={(event) => setPassword(event.target.value)}
              required
              type="password"
              value={password}
            />
          </label>
          <button
            className="mt-2 h-11 rounded-full bg-gradient-to-r from-[#ff7fc0] to-[#ff813e] text-sm font-bold text-[#171219] disabled:cursor-not-allowed disabled:opacity-60"
            disabled={isSubmitting}
            type="submit"
          >
            {isSubmitting ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-gray-500 dark:text-white/60">
          Don&apos;t have an account?{" "}
          <button
            className="font-semibold text-[#d94c91] underline dark:text-[#ff9acb]"
            onClick={onShowRegister}
            type="button"
          >
            Create one
          </button>
        </p>
      </section>
    </main>
  );
}
