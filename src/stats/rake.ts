/**
 * Rake pagato (SPEC §6.18): il rake di un piatto lo paga chi lo vince, perché
 * senza rake quei soldi sarebbero andati a lui. Nei piatti divisi si ripartisce
 * in proporzione a quanto ha incassato ciascuno, in centesimi interi.
 */
import type { Cents, Hand } from "../types";

/**
 * Rake attribuito a ogni giocatore che ha incassato qualcosa (`net + invested`).
 * Quote intere con il metodo dei resti maggiori: la somma è sempre il rake della
 * mano; a parità di resto il centesimo va a chi viene prima in `winners`.
 */
export function rakeShares(hand: Hand): Record<string, Cents> {
  const out: Record<string, Cents> = {};
  const collected = hand.winners.map((name) => ({
    name,
    amount: (hand.net[name] ?? 0) + (hand.invested[name] ?? 0),
  })).filter((c) => c.amount > 0);
  const total = collected.reduce((a, c) => a + c.amount, 0);
  if (hand.rake <= 0 || total <= 0) return out;
  let assigned = 0;
  const rest: { name: string; remainder: number; index: number }[] = [];
  collected.forEach((c, index) => {
    const share = Math.floor((hand.rake * c.amount) / total);
    out[c.name] = share;
    assigned += share;
    rest.push({ name: c.name, remainder: (hand.rake * c.amount) % total, index });
  });
  rest.sort((a, b) => b.remainder - a.remainder || a.index - b.index);
  for (let i = 0; i < hand.rake - assigned; i++) {
    const r = rest[i];
    if (r) out[r.name] = (out[r.name] ?? 0) + 1;
  }
  return out;
}

export interface RakeSummary {
  hands: number;
  /** Rake pagato in centesimi. */
  rake: Cents;
  /** Rake pagato in bb, sommato mano per mano (corretto anche con stake diversi). */
  rakeBb: number;
  /** Mani in cui l'hero ha pagato rake. */
  rakedPots: number;
}

/** Rake pagato dall'hero nelle mani date (quelle in cui è seduto). */
export function heroRake(hands: Iterable<Hand>, hero: string): RakeSummary {
  const sum: RakeSummary = { hands: 0, rake: 0, rakeBb: 0, rakedPots: 0 };
  for (const h of hands) {
    if (!h.players.some((p) => p.name === hero)) continue;
    sum.hands++;
    const share = rakeShares(h)[hero] ?? 0;
    if (share > 0) {
      sum.rake += share;
      sum.rakeBb += share / h.bb;
      sum.rakedPots++;
    }
  }
  return sum;
}
