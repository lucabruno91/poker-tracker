import type { Hand } from "../types";
import { handStats } from "./handStats";

/** Risultato dell'hero nelle mani giocate contro un avversario (SPEC §6.13). */
export interface HeadToHead {
  /** Mani in cui hero e avversario hanno messo soldi volontariamente (VPIP). */
  hands: number;
  /** Risultato netto dell'hero in quelle mani, in bb sommati mano per mano. */
  netBb: number;
  /** Di quelle, mani in cui entrambi sono arrivati allo showdown. */
  showdowns: number;
  /** Risultato netto dell'hero nelle mani allo showdown, in bb. */
  showdownBb: number;
  /** Mani con più di due giocatori VPIP: il risultato non è solo contro l'avversario. */
  multiway: number;
}

export function emptyHeadToHead(): HeadToHead {
  return { hands: 0, netBb: 0, showdowns: 0, showdownBb: 0, multiway: 0 };
}

/** Giocatori che hanno messo soldi volontariamente preflop (VPIP, SPEC §6.5). */
export function vpipPlayers(hand: Hand): string[] {
  return Object.entries(handStats(hand))
    .filter(([, c]) => c.vpip > 0)
    .map(([name]) => name);
}

function addHand(r: HeadToHead, hand: Hand, hero: string, opponent: string, vpipCount: number): void {
  const bb = (hand.net[hero] ?? 0) / hand.bb;
  r.hands++;
  r.netBb += bb;
  if (vpipCount > 2) r.multiway++;
  if (hand.showdown.includes(hero) && hand.showdown.includes(opponent)) {
    r.showdowns++;
    r.showdownBb += bb;
  }
}

/**
 * Risultato dell'hero contro un avversario (SPEC §6.13): mani in cui entrambi
 * sono VPIP, con il netto dell'hero in bb. Funzione pura.
 */
export function headToHead(hands: Iterable<Hand>, hero: string, opponent: string): HeadToHead {
  const r = emptyHeadToHead();
  if (hero === opponent) return r;
  for (const h of hands) {
    const vpip = vpipPlayers(h);
    if (vpip.includes(hero) && vpip.includes(opponent)) addHand(r, h, hero, opponent, vpip.length);
  }
  return r;
}

/**
 * `headToHead` per tutti gli avversari in una passata (per la lista Avversari).
 * Compaiono solo gli avversari con almeno una mano giocata contro l'hero.
 */
export function headToHeadAll(hands: Iterable<Hand>, hero: string): Map<string, HeadToHead> {
  const out = new Map<string, HeadToHead>();
  for (const h of hands) {
    const vpip = vpipPlayers(h);
    if (!vpip.includes(hero)) continue;
    for (const name of vpip) {
      if (name === hero) continue;
      let r = out.get(name);
      if (!r) out.set(name, (r = emptyHeadToHead()));
      addHand(r, h, hero, name, vpip.length);
    }
  }
  return out;
}
