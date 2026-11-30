/**
 * Stato della vista preflop nell'indirizzo: `#/preflop?modo=…&scenario=…&mano=…`
 * (SPEC §13.3). Valori sconosciuti → predefiniti.
 */
import { ALL_HANDS, scenarioKeys, type Hand, type Mode } from "./charts";
import { MODES } from "./data";

export interface PreflopState {
  mode: Mode;
  scenario: string;
  /** Mano da ispezionare, o nessuna. */
  hand: Hand | null;
}

export const DEFAULT_SCENARIO: Record<Mode, string> = {
  apertura: "BTN",
  facing: "BB_BTN",
  react3: "BTN_BLINDS",
  react4: "IP",
  squeeze: "BB_BTN_SB",
};

export function parsePreflopQuery(query: string): PreflopState {
  const p = new URLSearchParams(query);
  const m = p.get("modo");
  const mode: Mode = MODES.some((x) => x.id === m) ? (m as Mode) : "apertura";
  const s = p.get("scenario");
  const scenario = s && scenarioKeys(mode).includes(s) ? s : DEFAULT_SCENARIO[mode];
  const h = p.get("mano");
  return { mode, scenario, hand: h && ALL_HANDS.includes(h) ? h : null };
}

/** Query dell'indirizzo; vuota per lo stato predefinito. */
export function preflopQuery(s: PreflopState): string {
  const p = new URLSearchParams();
  if (s.mode !== "apertura" || s.scenario !== DEFAULT_SCENARIO.apertura) {
    p.set("modo", s.mode);
    p.set("scenario", s.scenario);
  }
  if (s.hand) p.set("mano", s.hand);
  return p.toString();
}
