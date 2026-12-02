/**
 * Tipo di piatto, posizione al flop e c-bet divise per contesto (SPEC §6.20).
 */
import type { Counters, Hand, Position } from "../types";
import { addInto, emptyCounters } from "./aggregate";
import { handStats } from "./handStats";

/** Tipo di piatto dal numero di rilanci preflop: 0 (con almeno un call), 1, 2, 3 o più. */
export type PotType = "limped" | "single" | "threeBet" | "fourBet";
export const POT_TYPES: PotType[] = ["limped", "single", "threeBet", "fourBet"];
export const POT_TYPE_LABEL: Record<PotType, string> = {
  limped: "Piatto limpato",
  single: "Un rilancio",
  threeBet: "3-bet",
  fourBet: "4-bet o più",
};

/** In posizione (ultimo a parlare dopo il flop) o fuori posizione. */
export type FlopPosition = "ip" | "oop";
export const FLOP_POSITION_LABEL: Record<FlopPosition, string> = { ip: "In posizione", oop: "Fuori posizione" };

/** Ordine di parola dopo il flop. In heads-up il BTN è anche SB e parla per ultimo. */
const POSTFLOP_ORDER: Position[] = ["SB", "BB", "EP", "UTG", "HJ", "CO", "BTN"];

/** Tipo di piatto della mano; null per il walk (nessun rilancio e nessun call). */
export function potType(hand: Hand): PotType | null {
  let raises = 0;
  let calls = 0;
  for (const a of hand.actions) {
    if (a.street !== "PRE") continue;
    if (a.kind === "raise") raises++;
    else if (a.kind === "call") calls++;
  }
  if (raises === 0) return calls > 0 ? "limped" : null;
  return raises === 1 ? "single" : raises === 2 ? "threeBet" : "fourBet";
}

/** Giocatori che hanno visto il flop (non hanno foldato preflop); vuoto senza flop. */
export function flopPlayers(hand: Hand): string[] {
  if (!hand.sawFlop) return [];
  const folded = new Set(hand.actions.filter((a) => a.street === "PRE" && a.kind === "fold").map((a) => a.player));
  return hand.players.map((p) => p.name).filter((n) => !folded.has(n));
}

/** Posizione al flop: «ip» se il giocatore parla per ultimo tra chi ha visto il flop; null se non l'ha visto. */
export function flopPosition(hand: Hand, player: string): FlopPosition | null {
  const players = flopPlayers(hand);
  if (!players.includes(player)) return null;
  const rank = (n: string) => POSTFLOP_ORDER.indexOf(hand.positions[n] ?? "EP");
  const mine = rank(player);
  return players.every((n) => n === player || rank(n) < mine) ? "ip" : "oop";
}

export interface CbetContextRow {
  pot: Exclude<PotType, "limped">;
  position: FlopPosition;
  /** Contatori della c-bet e della risposta (`flops`, `cbet*`, `foldCbet*`, `raiseCbet`, `cbetTurn*`). */
  counters: Counters;
}

/**
 * C-bet e risposta alla c-bet divise per tipo di piatto e posizione al flop.
 * Righe: un rilancio e 3-bet sempre (anche vuote), 4-bet o più solo con flop
 * visti; per ciascuno in posizione e fuori posizione. Funzione pura.
 */
export function cbetByContext(hands: Iterable<Hand>, player: string): CbetContextRow[] {
  const rows: CbetContextRow[] = [];
  for (const pot of ["single", "threeBet", "fourBet"] as const) {
    for (const position of ["ip", "oop"] as const) rows.push({ pot, position, counters: emptyCounters() });
  }
  for (const h of hands) {
    const pot = potType(h);
    if (pot === null || pot === "limped") continue;
    const position = flopPosition(h, player);
    if (!position) continue;
    const stats = handStats(h)[player];
    const row = rows.find((r) => r.pot === pot && r.position === position);
    if (stats && row) addInto(row.counters, stats);
  }
  const fourBetFlops = rows.filter((r) => r.pot === "fourBet").reduce((a, r) => a + r.counters.flops, 0);
  return rows.filter((r) => r.pot !== "fourBet" || fourBetFlops > 0);
}

/**
 * Tipi di piatto in cui la c-bet fuori posizione non è più bassa di quella in
 * posizione, con almeno `minCases` occasioni in entrambe (SPEC §6.20).
 */
export function oopCbetNotLower(rows: CbetContextRow[], minCases: number): CbetContextRow["pot"][] {
  const out: CbetContextRow["pot"][] = [];
  for (const pot of ["single", "threeBet", "fourBet"] as const) {
    const ip = rows.find((r) => r.pot === pot && r.position === "ip")?.counters;
    const oop = rows.find((r) => r.pot === pot && r.position === "oop")?.counters;
    if (!ip || !oop || ip.cbetOpp < minCases || oop.cbetOpp < minCases) continue;
    if (oop.cbet / oop.cbetOpp >= ip.cbet / ip.cbetOpp) out.push(pot);
  }
  return out;
}
