import { describe, expect, it } from "vitest";
import { STAT_REFERENCES, type StatKey } from "../src/stats/reference";
import { preflopSpots } from "../src/stats/preflopDecisions";
import { THEORY } from "../src/theory/data";
import { LABEL_THEORY, spotTheory, STAT_THEORY, theoryLinks } from "../src/theory/statLinks";
import { LABELS, type Position } from "../src/types";
import { HERO, mk, table } from "./preflopHands";

const IDS = new Set(THEORY.map((e) => e.id));

describe("collegamenti alla teoria", () => {
  it("ogni statistica ha almeno una voce, e ogni voce esiste", () => {
    for (const key of Object.keys(STAT_REFERENCES) as StatKey[]) {
      expect(STAT_THEORY[key].length, key).toBeGreaterThan(0);
      for (const id of STAT_THEORY[key]) expect(IDS.has(id), `${key} → ${id}`).toBe(true);
    }
  });

  it("le voci delle statistiche della #64", () => {
    expect(STAT_THEORY).toEqual({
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
    });
  });

  it("ogni etichetta ha la sua voce Table Score", () => {
    for (const l of LABELS) expect(IDS.has(LABEL_THEORY[l]), l).toBe(true);
    expect(LABEL_THEORY.Fish).toBe("ts-fish");
    expect(LABEL_THEORY.Roccia).toBe("ts-roccia");
    expect(LABEL_THEORY["Ibrido / bot"]).toBe("ts-bot");
  });

  it("spot del solver → voci", () => {
    const open = (pos: Position) => preflopSpots(mk(table(pos), [[HERO, "raise"]]), HERO);
    const facing = (pos: Position) => preflopSpots(mk(table(pos), [["U", "raise"], [HERO, "call"]]), HERO);
    expect(spotTheory(open("UTG")[0]!)).toEqual(["p-open"]);
    expect(spotTheory(open("SB")[0]!)).toEqual(["p-open", "p-sbopen"]);
    expect(spotTheory(facing("HJ")[0]!)).toEqual(["p-3bet-ip"]);
    expect(spotTheory(facing("BTN")[0]!)).toEqual(["p-3bet-ip"]);
    expect(spotTheory(facing("SB")[0]!)).toEqual(["p-3bet-sb"]);
    expect(spotTheory(facing("BB")[0]!)).toEqual(["p-bb-rfi", "p-bb-pol"]);
    const sb3 = preflopSpots(mk(table("SB"), [["U", "fold"], ["H", "fold"], ["C", "fold"], ["B", "fold"], [HERO, "raise"], ["G", "raise"], [HERO, "call"]]), HERO);
    expect(spotTheory(sb3[1]!)).toEqual(["p-sb-3bet"]);
  });

  it("ogni voce degli spot esiste", () => {
    for (const pos of ["UTG", "HJ", "CO", "BTN", "SB", "BB"] as Position[]) {
      for (const kind of ["open", "limp", "facing", "react3"] as const) {
        for (const id of spotTheory({ kind, position: pos })) expect(IDS.has(id), `${kind} ${pos} → ${id}`).toBe(true);
      }
    }
  });

  it("theoryLinks: titolo e indirizzo", () => {
    expect(theoryLinks(["hud-wtsd"])).toEqual([{ id: "hud-wtsd", title: "WTSD, W$SD e W$WSF", href: "#/teoria/hud-wtsd" }]);
    expect(theoryLinks(["non-esiste"])).toEqual([]);
  });
});
