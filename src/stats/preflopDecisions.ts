/**
 * Decisioni preflop dell'hero confrontate con le tabelle da solver del modulo
 * preflop (SPEC §6.15). Funzioni pure.
 */
import { catLabel, catOfHand, chartFor, freqOf, type CatId, type Chart, type Mode } from "../preflop/charts";
import { FACING_OPENERS } from "../preflop/data";
import type { Action, Hand, Position } from "../types";
import { handClass } from "./startingHands";
import { isoWeek, weekday } from "./calendar";
import { addDays } from "./filters";
import { sessionDate } from "./sessions";

/** Spot con una tabella da solver. */
export type SpotKind = "open" | "limp" | "facing" | "react3";
export const SPOT_KINDS: SpotKind[] = ["open", "limp", "facing", "react3"];

export const SPOT_KIND_LABEL: Record<SpotKind, string> = {
  open: "Apertura",
  limp: "BB contro il limp del SB",
  facing: "Contro un rilancio",
  react3: "SB contro la 3-bet del BB",
};

export interface PreflopSpot {
  kind: SpotKind;
  /** Modalità e scenario della tabella (`chartFor(mode, key)`). */
  mode: Mode;
  key: string;
  /** Posizione dell'hero. */
  position: Position;
  /** «HJ, apertura», «BB contro il rilancio del BTN»… */
  label: string;
  /** Indice, in `hand.actions`, della decisione dell'hero. */
  actionIndex: number;
}

export type HeroAction = "raise" | "call" | "check" | "fold";
/** In linea: la tabella gioca sempre l'azione (100%); mista: a volte; deviazione: mai (0%). */
export type DecisionOutcome = "inline" | "mixed" | "deviation";

export interface PreflopDecision {
  spot: PreflopSpot;
  /** Classe della mano dell'hero: "AKs", "55". */
  hand: string;
  action: HeroAction;
  /** «rilancia», «3-bet», «limp», «call», «check», «fold». */
  actionLabel: string;
  /** Frequenza (0-100) con cui la tabella gioca l'azione dell'hero. */
  freq: number;
  outcome: DecisionOutcome;
  /** Cosa dice la tabella per la mano: «Rilancia 48%», «3-bet 49% · Call 51%», «Fold». */
  chartLabel: string;
}

const ROLE_OF: Record<string, string> = { UTG: "di UTG", HJ: "dell'HJ", CO: "del CO", BTN: "del BTN", SB: "del SB" };

function spotLabel(kind: SpotKind, position: Position, key: string): string {
  switch (kind) {
    case "open": return `${position}, apertura`;
    case "limp": return "BB contro il limp del SB";
    case "facing": return `${position} contro il rilancio ${ROLE_OF[key.split("_")[1] ?? ""] ?? ""}`;
    case "react3": return "SB contro la 3-bet del BB";
  }
}

function spot(kind: SpotKind, mode: Mode, key: string, position: Position, actionIndex: number): PreflopSpot {
  return { kind, mode, key, position, label: spotLabel(kind, position, key), actionIndex };
}

/**
 * Spot da solver in cui l'hero ha preso una decisione preflop (SPEC §6.15).
 * Di solito uno; due quando il SB apre e risponde alla 3-bet del BB.
 */
export function preflopSpots(hand: Hand, hero: string): PreflopSpot[] {
  if (hand.heroName !== hero || !hand.heroCards || !handClass(hand.heroCards)) return [];
  const pos = hand.positions[hero];
  if (!pos || pos === "EP") return [];

  const pre: [Action, number][] = [];
  hand.actions.forEach((a, i) => {
    if (a.street === "PRE") pre.push([a, i]);
  });
  const first = pre.findIndex(([a]) => a.player === hero);
  if (first < 0) return [];
  const before = pre.slice(0, first).map(([a]) => a);
  const raises = before.filter((a) => a.kind === "raise");
  const calls = before.filter((a) => a.kind === "call");
  const at = pre[first]![1];

  if (raises.length === 0 && calls.length === 0) {
    if (pos === "BB") return [];
    const out = [spot("open", "apertura", pos, pos, at)];
    // SB contro la 3-bet del BB: il SB rilancia, il BB rilancia, tocca di nuovo al SB.
    if (pos === "SB" && pre[first]![0].kind === "raise") {
      const next = pre.slice(first + 1);
      const again = next.findIndex(([a]) => a.player === hero);
      const between = next.slice(0, again).map(([a]) => a);
      if (again >= 0 && between.length === 1 && between[0]!.kind === "raise" && hand.positions[between[0]!.player] === "BB") {
        out.push(spot("react3", "react3", "SB_BB", pos, next[again]![1]));
      }
    }
    return out;
  }
  if (raises.length === 0 && calls.length === 1 && pos === "BB" && hand.positions[calls[0]!.player] === "SB") {
    return [spot("limp", "apertura", "BB_LIMP", pos, at)];
  }
  if (raises.length === 1 && calls.length === 0) {
    const opener = hand.positions[raises[0]!.player];
    if (opener && FACING_OPENERS[pos]?.includes(opener)) return [spot("facing", "facing", `${pos}_${opener}`, pos, at)];
  }
  return [];
}

function heroAction(a: Action): HeroAction {
  return a.kind === "bet" ? "raise" : a.kind;
}

const PURE_ACTION: Record<CatId, HeroAction> = { R: "raise", B: "raise", C: "call", L: "call", K: "check", M: "raise", F: "fold" };

/** Frequenza (0-100) con cui la tabella gioca `action` con la mano `h` della categoria `cat`. */
function actionFreq(chart: Chart, cat: CatId, h: string, action: HeroAction): number {
  if (cat !== "M") return PURE_ACTION[cat] === action ? 100 : 0;
  const f = chart.freq?.[h];
  const { r, l } = f === undefined ? { r: 0, l: 0 } : freqOf(f);
  const rest = 100 - r - l;
  switch (action) {
    case "raise": return r;
    case "call": return l;
    case "check": return chart.rest === "K" ? rest : 0;
    case "fold": return chart.rest ? 0 : rest;
  }
}

function actionLabel(s: PreflopSpot, a: HeroAction): string {
  if (a === "raise") return s.mode === "facing" ? "3-bet" : s.mode === "react3" ? "4-bet" : "rilancia";
  if (a === "call") return s.mode === "apertura" ? "limp" : "call";
  return a;
}

/** Decisioni preflop dell'hero negli spot da solver, con l'esito rispetto alla tabella. */
export function preflopDecisions(hand: Hand, hero: string): PreflopDecision[] {
  const spots = preflopSpots(hand, hero);
  if (spots.length === 0) return [];
  const h = handClass(hand.heroCards ?? "")!;
  return spots.map((s) => {
    const chart = chartFor(s.mode, s.key);
    const cat = catOfHand(chart, h);
    const action = heroAction(hand.actions[s.actionIndex]!);
    const freq = actionFreq(chart, cat, h, action);
    return {
      spot: s,
      hand: h,
      action,
      actionLabel: actionLabel(s, action),
      freq,
      outcome: freq >= 100 ? "inline" : freq <= 0 ? "deviation" : "mixed",
      chartLabel: catLabel(chart, cat, h),
    };
  });
}

const SEVERITY: Record<DecisionOutcome, number> = { inline: 0, mixed: 1, deviation: 2 };

/** Esito peggiore tra le decisioni della mano; null se la mano non ha spot da solver. */
export function decisionOutcomeOfHand(hand: Hand, hero: string, kind?: SpotKind): DecisionOutcome | null {
  let worst: DecisionOutcome | null = null;
  for (const d of preflopDecisions(hand, hero)) {
    if (kind && d.spot.kind !== kind) continue;
    if (!worst || SEVERITY[d.outcome] > SEVERITY[worst]) worst = d.outcome;
  }
  return worst;
}

export interface DecisionSummaryRow {
  kind: SpotKind;
  position: Position;
  /** Decisioni (una per mano e spot). */
  hands: number;
  inline: number;
  mixed: number;
  deviation: number;
}

const POSITIONS: Position[] = ["UTG", "HJ", "CO", "BTN", "SB", "BB"];

/** Decisioni per spot e posizione, nell'ordine di SPOT_KINDS e delle posizioni. */
export function summarizeDecisions(hands: Iterable<Hand>, hero: string): DecisionSummaryRow[] {
  const rows = new Map<string, DecisionSummaryRow>();
  for (const hand of hands) {
    for (const d of preflopDecisions(hand, hero)) {
      const k = `${d.spot.kind}|${d.spot.position}`;
      let row = rows.get(k);
      if (!row) {
        row = { kind: d.spot.kind, position: d.spot.position, hands: 0, inline: 0, mixed: 0, deviation: 0 };
        rows.set(k, row);
      }
      row.hands++;
      row[d.outcome]++;
    }
  }
  return [...rows.values()].sort(
    (a, b) => SPOT_KINDS.indexOf(a.kind) - SPOT_KINDS.indexOf(b.kind) || POSITIONS.indexOf(a.position) - POSITIONS.indexOf(b.position),
  );
}

export const OUTCOME_LABEL: Record<DecisionOutcome, string> = { inline: "in linea", mixed: "mista", deviation: "deviazione" };

export interface DecisionWeek {
  /** Settimana ISO, "2026-W48" (SPEC §6.14). */
  id: string;
  /** Lunedì e domenica. */
  start: string;
  end: string;
  decisions: number;
  inline: number;
  mixed: number;
  deviation: number;
}

/**
 * Decisioni per settimana ISO, dalla più vecchia. La data è quella della mano
 * (ora locale del sito), come per le sessioni e il calendario.
 */
export function decisionsByWeek(hands: Iterable<Hand>, hero: string): DecisionWeek[] {
  const weeks = new Map<string, DecisionWeek>();
  for (const hand of hands) {
    const decisions = preflopDecisions(hand, hero);
    if (decisions.length === 0) continue;
    const date = sessionDate(hand);
    const { id } = isoWeek(date);
    let w = weeks.get(id);
    if (!w) {
      const start = addDays(date, -weekday(date));
      w = { id, start, end: addDays(start, 6), decisions: 0, inline: 0, mixed: 0, deviation: 0 };
      weeks.set(id, w);
    }
    for (const d of decisions) {
      w.decisions++;
      w[d.outcome]++;
    }
  }
  return [...weeks.values()].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}
