import { useEffect, useMemo, useState } from "react";
import { spotEquity, type EquitySpot } from "../stats/allInEv";
import type { EquityJob, EquityMessage } from "../stats/allIn.worker";
import { spotKey, type ReplayStep } from "../stats/replay";

/** Equity già calcolate, per chiave dello spot: valgono per tutta la visita della pagina. */
const cache = new Map<string, number>();

/**
 * Equity dell'hero agli spot del replay. Dal flop il calcolo esatto è immediato
 * (al massimo 990 board); quelli preflop (1,7 milioni di board) vanno nel Web
 * Worker dell'all-in EV. Restituisce l'equity di uno spot, o undefined se è
 * ancora in calcolo.
 */
export function useReplayEquity(steps: ReplayStep[]): (spot: EquitySpot) => number | undefined {
  const spots = useMemo(() => {
    const byKey = new Map<string, EquitySpot>();
    for (const s of steps) {
      const spot = s.decision?.equitySpot;
      if (spot) byKey.set(spotKey(spot), spot);
    }
    for (const [key, spot] of byKey) {
      if (spot.board.length >= 3 && !cache.has(key)) cache.set(key, spotEquity(spot));
    }
    return byKey;
  }, [steps]);

  const [, setTick] = useState(0);

  useEffect(() => {
    const jobs: EquityJob[] = [...spots]
      .filter(([key]) => !cache.has(key))
      .map(([id, s]) => ({ id, heroCards: s.heroCards, opponentCards: s.opponentCards, board: s.board }));
    if (jobs.length === 0 || typeof Worker === "undefined") return;
    const worker = new Worker(new URL("../stats/allIn.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (event: MessageEvent<EquityMessage>) => {
      cache.set(event.data.id, event.data.equity);
      setTick((t) => t + 1);
    };
    worker.postMessage(jobs);
    return () => worker.terminate();
  }, [spots]);

  return (spot) => cache.get(spotKey(spot));
}
