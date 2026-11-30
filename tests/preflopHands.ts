/** Mani sintetiche per i test delle deviazioni dal solver (SPEC §6.15). */
import type { ActionKind, Hand, Position } from "../src/types";

export const HERO = "Hero";
let nextId = 1;

/**
 * Mano sintetica: `seats` assegna le posizioni (l'hero è "Hero"), `pre` sono le
 * azioni preflop in ordine (i blind non sono azioni, SPEC §6.5).
 */
export function mk(
  seats: Record<string, Position>,
  pre: [string, ActionKind][],
  heroCards: string | null = "Ah Kd",
  playedAt = "2026-11-30T20:00:00",
): Hand {
  const names = Object.keys(seats);
  return {
    id: String(nextId++),
    table: "Test",
    maxSeats: 6,
    playedAt,
    sb: 1,
    bb: 2,
    buttonSeat: 1,
    players: names.map((name, i) => ({ seat: i + 1, name, stack: 200 })),
    positions: seats,
    heroName: names.includes(HERO) ? HERO : null,
    heroCards: names.includes(HERO) ? heroCards : null,
    board: [],
    actions: pre.map(([player, kind]) => ({ street: "PRE" as const, player, kind, ...(kind === "raise" ? { amount: 5 } : {}) })),
    net: Object.fromEntries(names.map((n) => [n, 0])),
    invested: {},
    pot: 0,
    sawFlop: false,
    showdown: [],
    winners: [],
    rake: 0,
    raw: "",
  };
}

export const SIX: Record<string, Position> = { U: "UTG", H: "HJ", C: "CO", B: "BTN", S: "SB", G: "BB" };
/** Tavolo a 6 con l'hero al posto della posizione indicata. */
export function table(heroPos: Position): Record<string, Position> {
  const out: Record<string, Position> = {};
  for (const [name, pos] of Object.entries(SIX)) out[pos === heroPos ? HERO : name] = pos;
  return out;
}
