"use client";

import { useRouter } from "next/navigation";
import { AlertCircle, LogIn, UserPlus } from "lucide-react";
import { useState, useTransition } from "react";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { useUserStore } from "@/stores/use-user-store";

type AuthMode = "sign-in" | "sign-up";

export function AuthForm() {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("sign-in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const setSessionToken = useUserStore((state) => state.setSessionToken);

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage(null);

    if (!isSupabaseConfigured()) {
      setMessage("Supabase is not configured. Add .env.local values first.");
      return;
    }

    startTransition(async () => {
      const supabase = createSupabaseBrowserClient();
      const result =
        mode === "sign-in"
          ? await supabase.auth.signInWithPassword({ email, password })
          : await supabase.auth.signUp({ email, password });

      if (result.error) {
        setMessage(result.error.message);
        return;
      }

      setSessionToken(result.data.session?.access_token ?? null);

      if (mode === "sign-up" && !result.data.session) {
        setMessage("Check your email to confirm the account, then sign in.");
        return;
      }

      router.push("/bookings");
      router.refresh();
    });
  };

  return (
    <form
      className="mx-auto w-full max-w-md rounded-lg border border-zinc-200 bg-white p-5 shadow-sm"
      onSubmit={submit}
    >
      <div>
        <p className="text-sm font-medium text-teal-700">Supabase Auth</p>
        <h1 className="mt-1 text-2xl font-semibold text-zinc-950">
          {mode === "sign-in" ? "Sign in" : "Create account"}
        </h1>
      </div>

      <div className="mt-6 grid gap-4">
        <label className="grid gap-2 text-sm font-medium text-zinc-700">
          Email
          <input
            autoComplete="email"
            className="h-11 rounded-md border border-zinc-300 px-3 outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-100"
            onChange={(event) => setEmail(event.target.value)}
            required
            type="email"
            value={email}
          />
        </label>
        <label className="grid gap-2 text-sm font-medium text-zinc-700">
          Password
          <input
            autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
            className="h-11 rounded-md border border-zinc-300 px-3 outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-100"
            minLength={6}
            onChange={(event) => setPassword(event.target.value)}
            required
            type="password"
            value={password}
          />
        </label>
      </div>

      {message ? (
        <div className="mt-4 flex gap-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{message}</span>
        </div>
      ) : null}

      <button
        className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-md bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
        disabled={isPending}
        type="submit"
      >
        {mode === "sign-in" ? (
          <LogIn className="size-4" aria-hidden="true" />
        ) : (
          <UserPlus className="size-4" aria-hidden="true" />
        )}
        {isPending ? "Working" : mode === "sign-in" ? "Sign in" : "Sign up"}
      </button>

      <button
        className="mt-3 h-10 w-full rounded-md border border-zinc-200 text-sm font-medium text-zinc-700 hover:bg-stone-100"
        onClick={() => setMode(mode === "sign-in" ? "sign-up" : "sign-in")}
        type="button"
      >
        {mode === "sign-in" ? "Create an account" : "Use an existing account"}
      </button>
    </form>
  );
}
