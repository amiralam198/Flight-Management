import Link from "next/link";
import { CalendarClock, Plane, Search } from "lucide-react";
import { AuthStatus } from "@/components/auth-status";
import { InstallPrompt } from "@/components/install-prompt";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-zinc-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link className="flex items-center gap-2 font-semibold" href="/">
            <span className="flex size-9 items-center justify-center rounded-md bg-teal-700 text-white">
              <Plane className="size-5" aria-hidden="true" />
            </span>
            <span>AeroManage</span>
          </Link>
          <nav className="hidden items-center gap-2 sm:flex">
            <Link
              className="flex h-10 items-center gap-2 rounded-md px-3 text-sm font-medium text-zinc-700 hover:bg-stone-100"
              href="/"
            >
              <Search className="size-4" aria-hidden="true" />
              Search
            </Link>
            <Link
              className="flex h-10 items-center gap-2 rounded-md px-3 text-sm font-medium text-zinc-700 hover:bg-stone-100"
              href="/bookings"
            >
              <CalendarClock className="size-4" aria-hidden="true" />
              My bookings
            </Link>
          </nav>
          <AuthStatus />
        </div>
      </header>
      {children}
      <InstallPrompt />
    </div>
  );
}
