import { create } from "zustand";

export type InstallPrompt = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export const useInstall = create<{ prompt: InstallPrompt | null; installed: boolean }>(() => ({
  prompt: null,
  installed: false,
}));

/**
 * The installed PWA reports `display-mode: standalone`; the Electron wrapper
 * keeps the browser user agent but appends "Electron". Both already are apps,
 * so the install call to action has nothing left to offer.
 */
export function isInstalledApp({
  standalone,
  userAgent,
}: {
  standalone: boolean;
  userAgent: string;
}) {
  return standalone || /electron/i.test(userAgent);
}

/** Observe once in the shared shell, so navigation never loses the prompt. */
export function observeInstallation() {
  const display = window.matchMedia("(display-mode: standalone)");
  const updateDisplay = () =>
    useInstall.setState({
      installed: isInstalledApp({ standalone: display.matches, userAgent: navigator.userAgent }),
    });
  const ready = (event: Event) => {
    event.preventDefault();
    useInstall.setState({ prompt: event as InstallPrompt });
  };
  const installed = () => useInstall.setState({ installed: true, prompt: null });
  updateDisplay();
  window.addEventListener("beforeinstallprompt", ready);
  window.addEventListener("appinstalled", installed);
  display.addEventListener("change", updateDisplay);
  return () => {
    window.removeEventListener("beforeinstallprompt", ready);
    window.removeEventListener("appinstalled", installed);
    display.removeEventListener("change", updateDisplay);
  };
}
