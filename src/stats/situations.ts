import type { Hand, Position } from "../types";
import { POSITION_ORDER } from "./byPosition";

/** Situazione preflop dell'hero alla sua prima azione (SPEC §6.16). */
export type Situation = "unopened" | "limped" | "raised" | "threeBet";
export const SITUATIONS: Situation[] = ["unopened", "limped", "raised", "threeBet"];

export const SITUATION_LABEL: Record<Situation, string> = {
  unopened: "Piatto non aperto",
  limped: "Dopo un limp",
  raised: "Contro un rilancio",
  threeBet: "Contro 3-bet o più",
};

/** Situazione dell'hero nella mano; null se non ha agito preflop (walk del BB) o non c'era. */
export function preflopSituation(hand: Hand, hero: string): Situation | null {
  let raises = 0;
  let calls = 0;
  for (const a of hand.actions) {
    if (a.street !== "PRE") continue;
    if (a.player === hero) {
      if (raises >= 2) return "threeBet";
      if (raises === 1) return "raised";
      return calls > 0 ? "limped" : "unopened";
    }
    if (a.kind === "raise") raises++;
    else if (a.kind === "call") calls++;
  }
  return null;
}

export interface SituationRow {
  situation: Situation;
  position: Position;
  hands: number;
  /** Risultato in bb, somma di `net / bb` delle mani. */
  netBb: number;
  bbPer100: number;
}

/** Risultato dell'hero per situazione preflop e posizione, dal peggiore. Funzione pura. */
export function resultsBySituation(hands: Iterable<Hand>, hero: string): SituationRow[] {
  const rows = new Map<string, SituationRow>();
  for (const h of hands) {
    const situation = preflopSituation(h, hero);
    const position = h.positions[hero];
    if (!situation || !position) continue;
    const key = `${situation}|${position}`;
    let row = rows.get(key);
    if (!row) {
      row = { situation, position, hands: 0, netBb: 0, bbPer100: 0 };
      rows.set(key, row);
    }
    row.hands++;
    row.netBb += (h.net[hero] ?? 0) / h.bb;
  }
  for (const r of rows.values()) r.bbPer100 = (100 * r.netBb) / r.hands;
  return [...rows.values()].sort(
    (a, b) =>
      a.netBb - b.netBb ||
      SITUATIONS.indexOf(a.situation) - SITUATIONS.indexOf(b.situation) ||
      POSITION_ORDER.indexOf(a.position) - POSITION_ORDER.indexOf(b.position),
  );
}
