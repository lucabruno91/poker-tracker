/**
 * Risultato dell'hero per tipo di avversario (SPEC §6.19): per etichetta degli
 * avversari con cui ha giocato la mano e per numero di fish seduti al tavolo.
 */
import { LABELS, type Hand, type Label } from "../types";
import { vpipPlayers } from "./headToHead";

/** Etichetta effettiva di un avversario (tua > Claude > automatica), null se non ne ha. */
export type LabelOf = (name: string) => Label | null;

/** Etichette che contano come giocatori deboli al tavolo. */
export const WEAK_LABELS: ReadonlySet<Label> = new Set<Label>(["Fish", "Balena"]);

/** Gruppi per numero di fish: 0, 1, 2, 3 o più. */
export const FISH_BUCKETS = [0, 1, 2, 3] as const;
export type FishBucket = (typeof FISH_BUCKETS)[number];

export interface TypeResult {
  hands: number;
  /** Risultato dell'hero in bb, sommato mano per mano. */
  netBb: number;
  /** 100 × netBb / hands. */
  bbPer100: number;
}

export interface LabelResult extends TypeResult {
  /** null = avversari senza etichetta. */
  label: Label | null;
}

export interface FishResult extends TypeResult {
  /** Numero di fish e balene seduti, 3 = «3 o più». */
  fish: FishBucket;
}

const per100 = (netBb: number, hands: number) => (hands > 0 ? (100 * netBb) / hands : 0);

/**
 * Per etichetta: le mani in cui l'hero ha giocato contro almeno un avversario
 * con quell'etichetta (entrambi VPIP, come in §6.13). Una mano conta una volta
 * per ogni etichetta presente. Ordine di `LABELS`, poi «senza etichetta»; solo
 * le righe con mani.
 */
export function resultsByOpponentLabel(hands: Iterable<Hand>, hero: string, labelOf: LabelOf): LabelResult[] {
  const map = new Map<Label | null, LabelResult>();
  for (const h of hands) {
    const vpip = vpipPlayers(h);
    if (!vpip.includes(hero)) continue;
    const bb = (h.net[hero] ?? 0) / h.bb;
    const labels = new Set(vpip.filter((n) => n !== hero).map((n) => labelOf(n)));
    for (const label of labels) {
      let row = map.get(label);
      if (!row) map.set(label, (row = { label, hands: 0, netBb: 0, bbPer100: 0 }));
      row.hands++;
      row.netBb += bb;
    }
  }
  return [...LABELS, null].flatMap((label) => {
    const row = map.get(label);
    return row ? [{ ...row, bbPer100: per100(row.netBb, row.hands) }] : [];
  });
}

/** Numero di avversari seduti con un'etichetta debole (Fish o Balena). */
export function weakOpponents(hand: Hand, hero: string, labelOf: LabelOf): number {
  return hand.players.filter((p) => {
    if (p.name === hero) return false;
    const label = labelOf(p.name);
    return label !== null && WEAK_LABELS.has(label);
  }).length;
}

/**
 * Per fish al tavolo: tutte le mani dell'hero, divise per numero di avversari
 * seduti nella mano con etichetta Fish o Balena (3 = «3 o più»). Solo le righe con mani.
 */
export function resultsByFishCount(hands: Iterable<Hand>, hero: string, labelOf: LabelOf): FishResult[] {
  const rows: FishResult[] = FISH_BUCKETS.map((fish) => ({ fish, hands: 0, netBb: 0, bbPer100: 0 }));
  for (const h of hands) {
    if (!h.players.some((p) => p.name === hero)) continue;
    const row = rows[Math.min(weakOpponents(h, hero, labelOf), 3)];
    if (!row) continue;
    row.hands++;
    row.netBb += (h.net[hero] ?? 0) / h.bb;
  }
  return rows.filter((r) => r.hands > 0).map((r) => ({ ...r, bbPer100: per100(r.netBb, r.hands) }));
}
