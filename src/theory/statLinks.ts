/**
 * Collegamenti dal tracker alle voci di teoria (SPEC §15.5): statistiche fuori
 * riferimento, spot del solver (§6.15) ed etichette degli avversari.
 */
import type { PreflopSpot } from "../stats/preflopDecisions";
import type { StatKey } from "../stats/reference";
import type { Label } from "../types";
import { href } from "../ui/router";
import { THEORY } from "./data";

/** Voci da studiare quando una statistica è fuori dall'intervallo ottimale. */
export const STAT_THEORY: Record<StatKey, string[]> = {
  vpip: ["p-open", "hud-gen"],
  pfr: ["p-open", "hud-gen"],
  threeBet: ["p-3bet-ip", "p-bb-pol"],
  foldTo3Bet: ["p-react-3bet"],
  steal: ["hud-popup-rfi", "p-open", "p-sbopen"],
  foldToSteal: ["p-bb-rfi", "hud-popup-rfi"],
  cbet: ["post-cb-ip", "hud-cbet"],
  cbetTurn: ["hud-cbet"],
  foldCbet: ["hud-foldcb"],
  raiseCbet: ["hud-raisecb"],
  wtsd: ["hud-wtsd"],
  wsd: ["hud-wtsd"],
  af: ["post-sizing"],
};

/** Voce Table Score di ogni etichetta degli avversari. */
export const LABEL_THEORY: Record<Label, string> = {
  "Regular forte": "ts-regforte",
  "Regular medio": "ts-regmedio",
  "Regular con leak": "ts-regleak",
  Roccia: "ts-roccia",
  "Ibrido / bot": "ts-bot",
  Fish: "ts-fish",
  Balena: "ts-balena",
};

/** Voci di uno spot del solver. Il BB contro il limp del SB non ha una voce dedicata. */
export function spotTheory(spot: Pick<PreflopSpot, "kind" | "position">): string[] {
  switch (spot.kind) {
    case "open": return spot.position === "SB" ? ["p-open", "p-sbopen"] : ["p-open"];
    case "limp": return [];
    case "facing":
      if (spot.position === "BB") return ["p-bb-rfi", "p-bb-pol"];
      return spot.position === "SB" ? ["p-3bet-sb"] : ["p-3bet-ip"];
    case "react3": return ["p-sb-3bet"];
  }
}

export interface TheoryLink {
  id: string;
  title: string;
  /** `#/teoria/<id>` */
  href: string;
}

const TITLES = new Map(THEORY.map((e) => [e.id, e.title]));

/** Titolo e indirizzo delle voci; gli id sconosciuti si saltano. */
export function theoryLinks(ids: string[]): TheoryLink[] {
  return ids.flatMap((id) => {
    const title = TITLES.get(id);
    return title ? [{ id, title, href: href.theory(id) }] : [];
  });
}
