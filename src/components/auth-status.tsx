"use client";

import Link from "next/link";
import { LogIn, LogOut, UserRound } from "lucide-react";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { useFlightStore } from "@/stores/use-flight-store";
import { useUserStore } from "@/stores/use-user-store";
import { useEffect, useState } from "react";

export function AuthStatus() {
  const configured = isSupabaseConfigured();
  const [email, setEmail] = useState<string | null>(null);
  const [loading, setLoading] = useState(configured);
  const setSessionToken = useUserStore((state) => state.setSessionToken);
  const resetUser = useUserStore((state) => state.resetUser);
  const resetFlightStore = useFlightStore((state) => state.resetAll);

  useEffect(() => {
    if (!configured) {
      return;
    }

    const supabase = createSupabaseBrowserClient();

    supabase.auth.getSession().then(({ data }) => {
      setEmail(data.session?.user.email ?? null);
      setSessionToken(data.session?.access_token ?? null);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setEmail(session?.user.email ?? null);
      setSessionToken(session?.access_token ?? null);
    });

    return () => subscription.unsubscribe();
  }, [configured, setSessionToken]);

  const signOut = async () => {
    if (configured) {
      const supabase = createSupabaseBrowserClient();
      await supabase.auth.signOut();
    }

    resetUser();
    resetFlightStore();
    setEmail(null);
  };

  if (!configured) {
    return (
      <span className="hidden rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900 sm:inline-flex">
        Demo mode
      </span>
    );
  }

  if (loading) {
    return (
      <span className="h-9 w-24 animate-pulse rounded-md bg-stone-100" aria-label="Loading auth state" />
    );
  }

  if (!email) {
    return (
      <Link
        className="flex h-10 items-center gap-2 rounded-md bg-zinc-950 px-3 text-sm font-medium text-white hover:bg-zinc-800"
        href="/auth"
      >
        <LogIn className="size-4" aria-hidden="true" />
        Sign in
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <span className="hidden max-w-[180px] items-center gap-2 truncate rounded-md border border-zinc-200 px-3 py-2 text-sm text-zinc-700 md:flex">
        <UserRound className="size-4 shrink-0" aria-hidden="true" />
        <span className="truncate">{email}</span>
      </span>
      <button
        className="flex size-10 items-center justify-center rounded-md border border-zinc-200 text-zinc-700 hover:bg-stone-100"
        onClick={signOut}
        title="Sign out"
        type="button"
      >
        <LogOut className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}
