import { describe, expect, it } from "vitest";
import {
  ALL_HANDS,
  catLabel,
  catOfHand,
  chartFor,
  combosOf,
  fmtPct,
  freqOf,
  limpPctFor,
  mixPct,
  openPctFor,
  pctOfSet,
  react3Shares,
  scenarioKeys,
  toSet,
  type Mode,
} from "./charts";
import { CASH_BB_VS_LIMP, CASH_DEEP_MIX, CASH_FACING, CASH_FACING_MIX, CASH_REACT3_MIX } from "./data";

/** Etichetta di una cella come nell'aria-label della griglia (SPEC §13.3). */
function cell(mode: Mode, key: string, hand: string): string {
  const chart = chartFor(mode, key);
  return catLabel(chart, catOfHand(chart, hand), hand).toLowerCase();
}

function catPct(mode: Mode, key: string, id: string): number {
  const cat = chartFor(mode, key).cats.find((c) => c.id === id);
  if (!cat) throw new Error(`categoria ${id} assente in ${mode}/${key}`);
  return cat.pct ?? pctOfSet(cat.set);
}

describe("griglia", () => {
  it("169 mani, 1326 combinazioni", () => {
    expect(ALL_HANDS).toHaveLength(169);
    expect(new Set(ALL_HANDS).size).toBe(169);
    expect(ALL_HANDS.reduce((n, h) => n + combosOf(h), 0)).toBe(1326);
    expect(ALL_HANDS.slice(0, 3)).toEqual(["AA", "AKs", "AQs"]);
    expect(ALL_HANDS[13]).toBe("AKo");
  });
});

// SPEC §13.4: percentuali pesate (combinazioni × frequenza / 1326), a un decimale
describe("percentuali di apertura", () => {
  it.each([
    ["UTG", "17,5%"],
    ["HJ", "21,7%"],
    ["CO", "27,8%"],
    ["BTN", "40,5%"],
    ["SB", "35,3%"],
  ])("apertura %s: %s", (pos, expected) => {
    expect(fmtPct(openPctFor(pos))).toBe(expected);
  });

  it("SB: 12,8% limp", () => {
    expect(fmtPct(limpPctFor("SB"))).toBe("12,8%");
  });

  it("BB contro limp del SB: 42,5% rilancio", () => {
    const raise = pctOfSet(toSet(CASH_BB_VS_LIMP.raise)) + mixPct(CASH_BB_VS_LIMP.mix);
    expect(fmtPct(raise)).toBe("42,5%");
    expect(fmtPct(100 - catPct("apertura", "BB_LIMP", "K"))).toBe("42,5%");
  });

  it("SB contro la 3-bet del BB: 26% 4-bet, 9% call del range di rilancio", () => {
    const { four, call } = react3Shares("SB_BB");
    expect(Math.round(four)).toBe(26);
    expect(Math.round(call)).toBe(9);
  });
});

describe("difese contro un rilancio (3-bet %, call %)", () => {
  it.each([
    ["HJ_UTG", "7,4%", "1,3%"],
    ["CO_UTG", "7,5%", "1,9%"],
    ["CO_HJ", "8,4%", "1,9%"],
    ["BTN_UTG", "7,5%", "3,3%"],
    ["BTN_HJ", "8,8%", "3,4%"],
    ["BTN_CO", "11,3%", "2,7%"],
    ["BB_SB", "17,5%", "25,5%"],
    ["SB_UTG", "6,6%", "2,9%"],
    ["SB_HJ", "7,9%", "3,2%"],
    ["SB_CO", "10,3%", "2,3%"],
    ["SB_BTN", "13,9%", "2,2%"],
    ["BB_UTG", "5,1%", "17,6%"],
    ["BB_HJ", "7,0%", "19,2%"],
    ["BB_CO", "8,9%", "22,6%"],
    ["BB_BTN", "13,0%", "26,5%"],
  ])("%s: 3-bet %s, call %s", (key, three, call) => {
    expect(fmtPct(catPct("facing", key, "R"))).toBe(three);
    expect(fmtPct(catPct("facing", key, "C"))).toBe(call);
  });

  it("tutte le tabelle contro un rilancio sono coperte", () => {
    expect(scenarioKeys("facing").sort()).toEqual(Object.keys(CASH_FACING).sort());
    expect(scenarioKeys("facing")).toHaveLength(15);
  });
});

describe("celle campione", () => {
  it.each<[Mode, string, string, string]>([
    ["apertura", "HJ", "55", "rilancia 48%"],
    ["apertura", "HJ", "K4s", "rilancia"],
    ["apertura", "HJ", "98s", "fold"],
    ["apertura", "UTG", "77", "rilancia 76%"],
    ["apertura", "UTG", "22", "fold"],
    ["apertura", "SB", "T5s", "limp"],
    ["apertura", "SB", "A8s", "rilancia 50% · limp 50%"],
    ["apertura", "SB", "Q8o", "limp 54%"],
    ["apertura", "SB", "94s", "fold"],
    ["apertura", "BB_LIMP", "A6s", "rilancia 46% · check 54%"],
    ["apertura", "BB_LIMP", "72o", "check"],
    ["facing", "HJ_UTG", "AQs", "3-bet 61% · call 39%"],
    ["facing", "HJ_UTG", "ATs", "3-bet 48% · call 33%"],
    ["facing", "HJ_UTG", "QJs", "fold"],
    ["facing", "BB_SB", "A2s", "3-bet 49% · call 51%"],
    ["facing", "BB_SB", "J4s", "3-bet 66% · call 7%"],
    ["react3", "SB_BB", "TT", "4-bet"],
    ["react3", "SB_BB", "KQs", "call"],
    ["react3", "SB_BB", "99", "4-bet 49% · call 51%"],
  ])("%s %s, %s → «%s»", (mode, key, hand, expected) => {
    expect(cell(mode, key, hand)).toBe(expected);
  });
});

describe("tabelle con frequenze miste", () => {
  const tables: [string, Record<string, Record<string, unknown>>][] = [
    ["CASH_DEEP_MIX", CASH_DEEP_MIX],
    ["CASH_FACING_MIX", CASH_FACING_MIX],
    ["CASH_REACT3_MIX", CASH_REACT3_MIX],
    ["CASH_BB_VS_LIMP", { mix: CASH_BB_VS_LIMP.mix }],
  ];
  it.each(tables)("%s: per ogni mano r + l ≤ 100", (_, table) => {
    for (const [scenario, mix] of Object.entries(table)) {
      for (const [hand, f] of Object.entries(mix)) {
        const { r, l } = freqOf(f as Parameters<typeof freqOf>[0]);
        expect(ALL_HANDS, `${scenario} ${hand}`).toContain(hand);
        expect(r + l, `${scenario} ${hand}`).toBeLessThanOrEqual(100);
        expect(Math.min(r, l), `${scenario} ${hand}`).toBeGreaterThanOrEqual(0);
      }
    }
  });
});

describe("scenari", () => {
  it("cinque modalità con almeno uno scenario ciascuna", () => {
    for (const mode of ["apertura", "facing", "react3", "react4", "squeeze"] as const) {
      expect(scenarioKeys(mode).length).toBeGreaterThan(0);
      for (const key of scenarioKeys(mode)) expect(chartFor(mode, key).title).toBeTruthy();
    }
  });

  it("niente scenario «BB (difesa)» generico", () => {
    expect(scenarioKeys("apertura")).toEqual(["UTG", "HJ", "CO", "BTN", "SB", "BB_LIMP"]);
    expect(scenarioKeys("facing")).not.toContain("BB");
  });
});
