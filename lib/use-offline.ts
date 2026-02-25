"use client";

import { useState, useEffect, useCallback } from "react";

export function useOnlineStatus() {
  const [online, setOnline] = useState(true);

  useEffect(() => {
    setOnline(navigator.onLine);
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);

  return online;
}

export function useServiceWorker() {
  const [swReady, setSwReady] = useState(false);

  useEffect(() => {
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;

    navigator.serviceWorker
      .register("/sw.js", { scope: "/" })
      .then((reg) => {
        setSwReady(true);

        if ("periodicSync" in reg) {
          (reg as unknown as { periodicSync: { register: (tag: string, opts: { minInterval: number }) => Promise<void> } })
            .periodicSync.register("check-reminders", { minInterval: 60_000 })
            .catch(() => {});
        }

        if ("sync" in reg) {
          (reg as unknown as { sync: { register: (tag: string) => Promise<void> } })
            .sync.register("sync-offline-actions")
            .catch(() => {});
        }
      })
      .catch(() => {});
  }, []);

  const triggerSync = useCallback(() => {
    if (!("serviceWorker" in navigator) || !navigator.serviceWorker.controller) return;
    navigator.serviceWorker.controller.postMessage({ type: "SYNC_NOW" });
  }, []);

  return { swReady, triggerSync };
}
