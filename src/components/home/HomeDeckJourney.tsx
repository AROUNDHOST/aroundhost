"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { usePrefersReducedMotion, useWebGLSupport } from "@/lib/useMedia";
import {
  DeckJourneyContext,
  type DeckJourneyShared,
  type DeckJourneyContextValue,
} from "@/components/home/deckJourneyContext";

const HomeDeckCanvas = dynamic(() => import("@/components/three/HomeDeckCanvas"), {
  ssr: false,
});

export default function HomeDeckJourney({ children }: { children: React.ReactNode }) {
  const reducedMotion = usePrefersReducedMotion();
  const webglSupported = useWebGLSupport();

  const shared = useRef<DeckJourneyShared>({ p: 0, pinStart: 0 });
  const [listeners] = useState(() => new Set<(p: number) => void>());
  const [webglAssetsReady, setWebglAssetsReady] = useState(false);
  const [pinned, setPinned] = useState(false);

  const live3d = webglSupported === true && !reducedMotion && webglAssetsReady;

  const subscribe = useCallback(
    (listener: (p: number) => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    [listeners],
  );

  const notify = useCallback(
    (p: number) => {
      listeners.forEach((listener) => listener(p));
    },
    [listeners],
  );

  const setManualProgress = useCallback(
    (p: number) => {
      const next = Math.min(1, Math.max(0, p));
      shared.current.p = next;
      notify(next);
    },
    [shared, notify],
  );

  const handleCanvasReady = useCallback(() => {
    setWebglAssetsReady(true);
  }, []);

  useEffect(() => {
    notify(shared.current.p);
  }, [notify, shared]);

  useLayoutEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    if (reducedMotion || webglSupported !== true) {
      setPinned(false);
      shared.current.p = 0;
      shared.current.pinStart = 0;
      notify(0);
      return;
    }

    const target = document.querySelector<HTMLElement>("[data-unbox-pin]");
    if (!target) {
      setPinned(false);
      return;
    }

    const ctx = gsap.context(() => {
      const st = ScrollTrigger.create({
        trigger: target,
        pin: true,
        start: "top top",
        end: () =>
          `+=${Math.round(window.innerHeight * (window.innerWidth < 768 ? 2.25 : 2.6))}`,
        scrub: true,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          shared.current.p = self.progress;
          shared.current.pinStart = self.start;
          notify(self.progress);
        },
        onRefresh: (self) => {
          shared.current.p = self.progress;
          shared.current.pinStart = self.start;
          notify(self.progress);
        },
      });
      shared.current.p = st.progress;
      shared.current.pinStart = st.start;
      setPinned(true);
    }, target);

    return () => {
      ctx.revert();
      setPinned(false);
    };
  }, [reducedMotion, webglSupported, notify, shared]);

  const value = useMemo<DeckJourneyContextValue>(
    () => ({
      shared,
      subscribe,
      setManualProgress,
      live3d,
      pinned,
      reducedMotion,
      webglSupported,
    }),
    [subscribe, setManualProgress, live3d, pinned, reducedMotion, webglSupported],
  );

  const showCanvas = webglSupported === true && !reducedMotion;

  return (
    <DeckJourneyContext.Provider value={value}>
      {showCanvas ? (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-10"
          style={{ pointerEvents: "none" }}
        >
          <HomeDeckCanvas shared={shared} onReady={handleCanvasReady} />
        </div>
      ) : null}
      {children}
    </DeckJourneyContext.Provider>
  );
}
