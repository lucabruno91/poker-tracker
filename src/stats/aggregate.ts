import type { Cents, Counters } from "../types";

export function emptyCounters(): Counters {
  return {
    hands: 0, vpip: 0, pfr: 0, limp: 0,
    threeBet: 0, threeBetOpp: 0, foldTo3Bet: 0, foldTo3BetOpp: 0,
    stealOpp: 0, steal: 0, foldToStealOpp: 0, foldToSteal: 0,
    flops: 0, wtsd: 0, wsd: 0, cbet: 0, cbetOpp: 0,
    foldCbetOpp: 0, foldCbet: 0, raiseCbet: 0, cbetTurnOpp: 0, cbetTurn: 0,
    aggr: 0, calls: 0,
    net: 0,
  };
}

const KEYS = Object.keys(emptyCounters()) as (keyof Counters)[];

/**
 * Somma b in a (modifica a) e lo restituisce. Un campo assente vale 0: le
 * sessioni salvate prima di un nuovo contatore non lo hanno (SPEC §7).
 */
export function addInto(a: Counters, b: Counters): Counters {
  for (const k of KEYS) a[k] = (a[k] ?? 0) + (b[k] ?? 0);
  return a;
}

export function sumCounters(list: Iterable<Counters>): Counters {
  const total = emptyCounters();
  for (const c of list) addInto(total, c);
  return total;
}

export interface Ratio {
  /** null se il denominatore è 0. */
  value: number | null;
  /** Numero di casi (denominatore). */
  cases: number;
}

export function ratio(num: number, den: number): Ratio {
  return { value: den > 0 ? num / den : null, cases: den };
}

export interface DisplayStats {
  vpip: Ratio;
  pfr: Ratio;
  threeBet: Ratio;
  foldTo3Bet: Ratio;
  steal: Ratio;
  foldToSteal: Ratio;
  cbet: Ratio;
  cbetTurn: Ratio;
  foldCbet: Ratio;
  raiseCbet: Ratio;
  wtsd: Ratio;
  wsd: Ratio;
  af: Ratio;
}

export function displayStats(c: Counters): DisplayStats {
  return {
    vpip: ratio(c.vpip, c.hands),
    pfr: ratio(c.pfr, c.hands),
    threeBet: ratio(c.threeBet, c.threeBetOpp),
    foldTo3Bet: ratio(c.foldTo3Bet, c.foldTo3BetOpp),
    steal: ratio(c.steal, c.stealOpp),
    foldToSteal: ratio(c.foldToSteal, c.foldToStealOpp),
    cbet: ratio(c.cbet, c.cbetOpp),
    cbetTurn: ratio(c.cbetTurn, c.cbetTurnOpp),
    foldCbet: ratio(c.foldCbet, c.foldCbetOpp),
    raiseCbet: ratio(c.raiseCbet, c.foldCbetOpp),
    wtsd: ratio(c.wtsd, c.flops),
    wsd: ratio(c.wsd, c.wtsd),
    af: ratio(c.aggr, c.calls),
  };
}

/** Risultato in big blind (numero decimale, solo per la visualizzazione). */
export function netInBb(net: Cents, bb: Cents): number {
  return net / bb;
}

export function bbPer100(net: Cents, bb: Cents, hands: number): number | null {
  return hands > 0 ? (100 * (net / bb)) / hands : null;
}
