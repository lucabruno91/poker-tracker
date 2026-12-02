/**
 * Affidabilità del bb/100 (SPEC §6.17): deviazione standard, intervallo di
 * confidenza al 95% e mani necessarie, dai risultati mano per mano in bb.
 */

/** Quantile della normale standard per un intervallo al 95%. */
export const Z95 = 1.959963984540054;

/** Mani minime per mostrare la stima: sotto, la deviazione standard è troppo instabile. */
export const MIN_HANDS_FOR_CONFIDENCE = 100;

export interface WinrateConfidence {
  hands: number;
  /** 100 × media dei risultati per mano. */
  bb100: number;
  /** Deviazione standard in bb/100: 10 × deviazione standard (campionaria) per mano. */
  sd100: number;
  /** Errore standard del bb/100: 10 × sd100 / √mani. */
  se100: number;
  /** Estremi dell'intervallo al 95%: bb100 ± Z95 × se100. */
  low: number;
  high: number;
  /** Probabilità che il vero win rate sia positivo (approssimazione normale). */
  pPositive: number;
}

/** Risultato di ogni mano dalla serie cumulata: differenze tra punti successivi. */
export function handResults(cumulative: number[]): number[] {
  return cumulative.map((v, i) => v - (i > 0 ? (cumulative[i - 1] ?? 0) : 0));
}

/** Funzione di ripartizione della normale standard (Abramowitz-Stegun 7.1.26, errore < 1,5e−7). */
export function normalCdf(x: number): number {
  const z = Math.abs(x) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * z);
  const poly = t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
  const erf = 1 - poly * Math.exp(-z * z);
  return x >= 0 ? (1 + erf) / 2 : (1 - erf) / 2;
}

/** Stima del win rate con il suo intervallo; null con meno di 2 mani. */
export function winrateConfidence(results: number[]): WinrateConfidence | null {
  const n = results.length;
  if (n < 2) return null;
  const mean = results.reduce((a, r) => a + r, 0) / n;
  const variance = results.reduce((a, r) => a + (r - mean) ** 2, 0) / (n - 1);
  const sd100 = 10 * Math.sqrt(variance);
  const se100 = (10 * sd100) / Math.sqrt(n);
  const bb100 = 100 * mean;
  const pPositive = se100 > 0 ? normalCdf(bb100 / se100) : bb100 > 0 ? 1 : bb100 < 0 ? 0 : 0.5;
  return { hands: n, bb100, sd100, se100, low: bb100 - Z95 * se100, high: bb100 + Z95 * se100, pPositive };
}

/** Mani necessarie perché l'intervallo al 95% sia ±`margin` bb/100, con questa deviazione standard. */
export function handsForMargin(sd100: number, margin: number): number {
  return Math.ceil(((Z95 * 10 * sd100) / margin) ** 2);
}
