"use client";

import { useEffect } from "react";

const STORAGE_KEY = "around-chunk-reload-at";
const COOLDOWN_MS = 60_000;

function isChunkError(message: string) {
  return (
    message.includes("ChunkLoadError") ||
    /Loading (?:CSS )?chunk \S+ failed/i.test(message) ||
    /Failed to fetch dynamically imported module/i.test(message) ||
    /error loading dynamically imported module/i.test(message)
  );
}

export default function ChunkErrorRecovery() {
  useEffect(() => {
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has("_cb")) {
        url.searchParams.delete("_cb");
        window.history.replaceState(window.history.state, "", url.toString());
      }
    } catch {
      // Ignore URL cleanup errors
    }

    const recover = () => {
      try {
        const last = Number(sessionStorage.getItem(STORAGE_KEY) ?? "0");
        if (Date.now() - last < COOLDOWN_MS) return;
        sessionStorage.setItem(STORAGE_KEY, String(Date.now()));
      } catch {
        if (window.location.search.includes("_cb=")) return;
      }

      const url = new URL(window.location.href);
      url.searchParams.set("_cb", String(Date.now()));
      window.location.replace(url.toString());
    };

    const onError = (event: ErrorEvent | Event) => {
      if ("message" in event && typeof event.message === "string" && isChunkError(event.message)) {
        recover();
        return;
      }
      const target = event.target;
      if (target instanceof HTMLScriptElement || target instanceof HTMLLinkElement) {
        const src = target instanceof HTMLScriptElement ? target.src : target.href;
        if (src.includes("/_next/static/")) recover();
      }
    };

    const onRejection = (event: PromiseRejectionEvent) => {
      const reason = event.reason;
      const message =
        typeof reason === "string"
          ? reason
          : reason && typeof reason.message === "string"
            ? reason.message
            : "";
      if (isChunkError(message)) recover();
    };

    window.addEventListener("error", onError, true);
    window.addEventListener("unhandledrejection", onRejection);

    return () => {
      window.removeEventListener("error", onError, true);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);

  return null;
}
