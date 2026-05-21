"use client";

import { Download, X } from "lucide-react";
import { useEffect, useState } from "react";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

export function InstallPrompt() {
  const [installEvent, setInstallEvent] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const handler = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as BeforeInstallPromptEvent);
    };

    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  if (!installEvent || dismissed) {
    return null;
  }

  const install = async () => {
    await installEvent.prompt();
    await installEvent.userChoice;
    setInstallEvent(null);
  };

  return (
    <div className="fixed inset-x-3 bottom-3 z-50 mx-auto flex max-w-md items-center justify-between gap-3 rounded-lg border border-zinc-200 bg-white p-3 shadow-lg sm:hidden">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-zinc-950">Install AeroManage</p>
        <p className="text-xs text-zinc-500">Add it to your home screen.</p>
      </div>
      <div className="flex items-center gap-2">
        <button
          className="flex size-10 items-center justify-center rounded-md bg-teal-700 text-white"
          onClick={install}
          title="Install app"
          type="button"
        >
          <Download className="size-4" aria-hidden="true" />
        </button>
        <button
          className="flex size-10 items-center justify-center rounded-md border border-zinc-200 text-zinc-700"
          onClick={() => setDismissed(true)}
          title="Dismiss install prompt"
          type="button"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
