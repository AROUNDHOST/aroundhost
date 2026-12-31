"use client";

import { createContext, useContext } from "react";

export type DeckJourneyShared = {
  p: number;
  pinStart: number;
};

export type DeckJourneyContextValue = {
  shared: { current: DeckJourneyShared };
  subscribe: (listener: (p: number) => void) => () => void;
  setManualProgress: (p: number) => void;
  live3d: boolean;
  pinned: boolean;
  reducedMotion: boolean;
  webglSupported: boolean | null;
};

export const DeckJourneyContext = createContext<DeckJourneyContextValue | null>(null);

export function useDeckJourney() {
  const ctx = useContext(DeckJourneyContext);
  if (!ctx) throw new Error("useDeckJourney must be used inside HomeDeckJourney");
  return ctx;
}
