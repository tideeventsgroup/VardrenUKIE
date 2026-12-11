"use client";
import * as React from "react";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };
type InstallState = { canInstall: boolean; installed: boolean; ios: boolean; install: () => Promise<void> };

const InstallContext = React.createContext<InstallState>({ canInstall: false, installed: false, ios: false, install: async () => {} });
export const useInstall = () => React.useContext(InstallContext);

/** Registers the service worker (production only) and exposes the browser's install prompt. */
export function PwaProvider({ children }: { children: React.ReactNode }) {
  const [event, setEvent] = React.useState<InstallEvent | null>(null);
  const [installed, setInstalled] = React.useState(false);
  const [ios, setIos] = React.useState(false);

  React.useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    setInstalled(standalone);
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent) && !standalone);
    const before = (e: Event) => { e.preventDefault(); setEvent(e as InstallEvent); };
    const done = () => { setInstalled(true); setEvent(null); };
    window.addEventListener("beforeinstallprompt", before);
    window.addEventListener("appinstalled", done);
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      void navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => { /* the app works without it */ });
    }
    return () => { window.removeEventListener("beforeinstallprompt", before); window.removeEventListener("appinstalled", done); };
  }, []);

  const install = React.useCallback(async () => {
    if (!event) return;
    await event.prompt();
    await event.userChoice.catch(() => undefined);
    setEvent(null);
  }, [event]);

  const value = React.useMemo(() => ({ canInstall: Boolean(event) && !installed, installed, ios, install }), [event, installed, ios, install]);
  return <InstallContext.Provider value={value}>{children}</InstallContext.Provider>;
}
