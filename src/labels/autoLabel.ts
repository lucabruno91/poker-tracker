import type { Counters, Label, PlayerProfile } from "../types";

export const MIN_HANDS_FOR_LABEL = 15;
export const SMALL_SAMPLE_HANDS = 45;

/** Etichetta automatica (solo suggerimento, SPEC §6.6). */
export function autoLabel(c: Counters): Label | null {
  if (c.hands < MIN_HANDS_FOR_LABEL) return null;
  const vpip = (100 * c.vpip) / c.hands;
  const pfr = (100 * c.pfr) / c.hands;
  if (vpip >= 55) return "Balena";
  if (vpip >= 35 && vpip - pfr >= 10) return "Fish";
  if (vpip <= 15) return "Roccia";
  return null;
}

const RULE: Partial<Record<Label, string>> = {
  Balena: "VPIP almeno 55%",
  Fish: "VPIP almeno 35% e almeno 10 punti sopra il PFR",
  Roccia: "VPIP al massimo 15%",
};

/** Perché le statistiche danno quell'etichetta automatica; null se non ne danno. */
export function autoLabelReason(c: Counters): string | null {
  const label = autoLabel(c);
  if (!label) return null;
  const pct = (n: number) => `${Math.round((100 * n) / c.hands)}%`;
  return `VPIP ${pct(c.vpip)}, PFR ${pct(c.pfr)} su ${c.hands} mani: ${RULE[label]}.`;
}

export type LabelSource = "user" | "claude" | "auto";

export interface EffectiveLabel {
  label: Label | null;
  source: LabelSource | null;
  /** Meno di 15 mani e nessuna etichetta: «da osservare». */
  toObserve: boolean;
  /** Meno di 45 mani: campione piccolo. */
  smallSample: boolean;
  /**
   * Etichetta automatica, quando quella mostrata è tua o di Claude ed è diversa.
   * Null se coincidono o se le statistiche non danno un'etichetta.
   */
  autoDiffers: Label | null;
  /** Motivo dell'etichetta automatica (vedi `autoLabelReason`), se `autoDiffers`. */
  autoReason: string | null;
}

/** Precedenza: utente > Claude > automatica. */
export function effectiveLabel(profile: PlayerProfile | undefined, c: Counters): EffectiveLabel {
  const smallSample = c.hands < SMALL_SAMPLE_HANDS;
  const auto = autoLabel(c);
  const chosen = profile?.label ? ("user" as const) : profile?.claudeLabel ? ("claude" as const) : null;
  const shown = profile?.label ?? profile?.claudeLabel;
  if (chosen && shown) {
    const differs = auto !== null && auto !== shown ? auto : null;
    return {
      label: shown,
      source: chosen,
      toObserve: false,
      smallSample,
      autoDiffers: differs,
      autoReason: differs ? autoLabelReason(c) : null,
    };
  }
  return {
    label: auto,
    source: auto ? "auto" : null,
    toObserve: c.hands < MIN_HANDS_FOR_LABEL,
    smallSample,
    autoDiffers: null,
    autoReason: null,
  };
}
