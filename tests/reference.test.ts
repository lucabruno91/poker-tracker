/**
 * Valori di riferimento della SPEC §11, calcolati sulle hand history reali.
 *
 * Le hand history (`fixtures/*.txt`) e i valori attesi (`fixtures/reference.json`)
 * contengono nomi di altri giocatori e restano fuori da git. Senza quei file
 * questi test vengono saltati; con i file DEVONO passare tutti.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { netImbalance, parseHand } from "../src/parser/parseHand";
import { splitHands } from "../src/parser/splitHands";
import { handStats } from "../src/stats/handStats";
import { addInto, emptyCounters } from "../src/stats/aggregate";
import { buildSessions } from "../src/stats/sessions";
import { preflopSituation, resultsBySituation } from "../src/stats/situations";
import { buildReplay } from "../src/stats/replay";
import { checkReplay } from "./helpers";
import { classifyAllIn, expectedNet, spotEquity } from "../src/stats/allInEv";
import { groupEvenings } from "../src/stats/evenings";
import { playerByPosition } from "../src/stats/byPosition";
import { heroByStartingHand } from "../src/stats/startingHands";
import { buildResultSeries, sessionRangeAt, summarizeRange } from "../src/stats/series";
import { handResults, handsForMargin, winrateConfidence } from "../src/stats/variance";
import { heroRake, rakeShares } from "../src/stats/rake";
import { resultsByFishCount, resultsByOpponentLabel } from "../src/stats/opponentTypes";
import { countersFor } from "../src/stats/players";
import { effectiveLabel } from "../src/labels/autoLabel";
import { vpipPlayers } from "../src/stats/headToHead";
import { cbetByContext, oopCbetNotLower, potType } from "../src/stats/potTypes";
/** Ordine dei contatori della tabella c-bet per tipo di piatto nella SPEC §11. */
const CBET_KEYS = ["flops", "cbet", "cbetOpp", "cbetTurn", "cbetTurnOpp", "foldCbet", "foldCbetOpp", "raiseCbet"] as const;
import type { Counters, Hand } from "../src/types";

interface Reference {
  hero: string;
  sessions: { table: string; date: string; hands: number; net: number; rebuys: number; heroEnd: number; counters: number[] }[];
  totals: { net: number; rebuys: number; hands: number; netBb: number; counters: number[] };
  opponents: { name: string; counters: number[]; tables: string[] }[];
  sidePot: { handId: string; heroNet: number; heroCollectedLines: number; sittingOut: string };
  specialName: { name: string; table: string };
}

const DIR = join(__dirname, "..", "fixtures");
const REF_FILE = join(DIR, "reference.json");
const files = existsSync(DIR) ? readdirSync(DIR).filter((f) => f.endsWith(".txt")) : [];
const enabled = files.length > 0 && existsSync(REF_FILE);

/** Ordine dei contatori dell'hero nella SPEC §11. */
const HERO_KEYS: (keyof Counters)[] = [
  "hands", "vpip", "pfr", "limp", "threeBet", "threeBetOpp", "foldTo3Bet", "foldTo3BetOpp",
  "flops", "wtsd", "wsd", "cbet", "cbetOpp", "aggr", "calls",
];
/** Ordine dei contatori degli avversari nella SPEC §11. */
const OPP_KEYS: (keyof Counters)[] = [
  "hands", "vpip", "pfr", "limp", "threeBet", "threeBetOpp", "flops", "wtsd", "wsd", "aggr", "calls",
];

function loadAll(): Hand[] {
  const byId = new Map<string, Hand>();
  for (const f of files) {
    for (const text of splitHands(readFileSync(join(DIR, f), "utf8"))) {
      const r = parseHand(text);
      if (r.ok) byId.set(r.hand.id, r.hand);
    }
  }
  return [...byId.values()];
}

describe.skipIf(!enabled)("valori di riferimento (fixture reali)", () => {
  const ref = enabled ? (JSON.parse(readFileSync(REF_FILE, "utf8")) as Reference) : null;
  const hands = enabled ? loadAll() : [];
  const sessions = ref ? buildSessions(hands, ref.hero) : [];
  if (!ref) return;

  it("Σ net = −rake per ogni mano", () => {
    expect(hands.filter((h) => netImbalance(h) !== 0).map((h) => h.id)).toEqual([]);
  });

  it("sessioni dell'hero", () => {
    expect(sessions.map((s) => [s.table, s.date, s.hero.hands, s.net, s.rebuys, s.heroEnd])).toEqual(
      ref.sessions.map((s) => [s.table, s.date, s.hands, s.net, s.rebuys, s.heroEnd]),
    );
    for (const s of sessions) {
      expect(s.heroEnd - s.heroStart - s.rebuys, s.id).toBe(s.net);
      expect(s.issues, s.id).toBeUndefined();
    }
  });

  it("totali e ultimo valore del grafico", () => {
    const net = sessions.reduce((a, s) => a + s.net, 0);
    expect(net).toBe(ref.totals.net);
    expect(sessions.reduce((a, s) => a + s.rebuys, 0)).toBe(ref.totals.rebuys);
    expect(sessions.reduce((a, s) => a + s.hero.hands, 0)).toBe(ref.totals.hands);
    expect(net / 2).toBe(ref.totals.netBb);
  });

  it("per posizione: la somma dà i totali", () => {
    const rows = playerByPosition(hands, ref.hero);
    expect(rows.reduce((a, r) => a + r.counters.hands, 0)).toBe(ref.totals.hands);
    expect(rows.reduce((a, r) => a + r.counters.net, 0)).toBe(ref.totals.net);
    expect(rows.reduce((a, r) => a + r.netBb, 0)).toBeCloseTo(ref.totals.netBb, 9);
  });

  it("per mano iniziale: la somma dà i totali", () => {
    const res = [...heroByStartingHand(hands, ref.hero).values()];
    expect(res.reduce((a, r) => a + r.hands, 0)).toBe(ref.totals.hands);
    expect(res.reduce((a, r) => a + r.netBb, 0)).toBeCloseTo(ref.totals.netBb, 9);
  });

  it("grafico: ultimo valore e totale = showdown + senza showdown", () => {
    const series = buildResultSeries(sessions, new Map(hands.map((h) => [h.id, h])), ref.hero);
    expect(series.total).toHaveLength(ref.totals.hands);
    expect(series.total.at(-1)).toBeCloseTo(ref.totals.netBb, 9);
    series.total.forEach((t, i) => expect(t).toBeCloseTo((series.showdown[i] ?? 0) + (series.nonShowdown[i] ?? 0), 9));
  });

  it("serate: i totali sono quelli delle sessioni", () => {
    const evenings = groupEvenings(sessions, new Map(hands.map((h) => [h.id, h])));
    expect(evenings.flatMap((e) => e.sessionIds).sort()).toEqual(sessions.map((s) => s.id).sort());
    expect(evenings.reduce((a, e) => a + e.net, 0)).toBe(ref.totals.net);
    expect(evenings.reduce((a, e) => a + e.rebuys, 0)).toBe(ref.totals.rebuys);
    expect(evenings.reduce((a, e) => a + e.hands, 0)).toBe(ref.totals.hands);
  });

  it("all-in EV: equity valide e serie coerente", () => {
    const byId = new Map(hands.map((h) => [h.id, h]));
    const expected = new Map<string, number>();
    let spots = 0;
    let multiway = 0;
    let actualBb = 0;
    for (const h of hands) {
      const k = classifyAllIn(h, ref.hero);
      if (k.kind === "multiway") multiway++;
      if (k.kind !== "spot") continue;
      spots++;
      const eq = spotEquity(k.spot);
      expect(eq, h.id).toBeGreaterThanOrEqual(0);
      expect(eq, h.id).toBeLessThanOrEqual(1);
      expected.set(h.id, expectedNet(h, ref.hero, eq));
      actualBb += (h.net[ref.hero] ?? 0) / h.bb;
    }
    const series = buildResultSeries(sessions, byId, ref.hero, expected);
    const evBb = [...expected].reduce((a, [id, v]) => a + v / (byId.get(id)?.bb ?? 2), 0);
    expect(series.allInEv).toHaveLength(ref.totals.hands);
    expect(series.allInEv.at(-1)).toBeCloseTo(ref.totals.netBb - actualBb + evBb, 6);
    console.log(`all-in: ${spots} spot, ${multiway} multiway, reale ${actualBb.toFixed(1)} bb, atteso ${evBb.toFixed(1)} bb`);
  }, 120_000);

  it("replay: invarianti su tutte le mani", () => {
    for (const h of hands) checkReplay(h, buildReplay(h));
  });

  it("selezione nel grafico: la somma delle sessioni dà il totale", () => {
    const series = buildResultSeries(sessions, new Map(hands.map((h) => [h.id, h])), ref.hero);
    const n = series.total.length;
    const starts = [...new Set(series.sessionStarts.filter((x) => x < n))];
    const sum = starts.reduce((a, st) => {
      const [from, to] = sessionRangeAt(series.sessionStarts, n, st);
      return a + summarizeRange(series, from, to).totalBb;
    }, 0);
    expect(sum).toBeCloseTo(ref.totals.netBb, 9);
    expect(starts).toHaveLength(ref.sessions.length);
  });

  for (const expected of ref.sessions) {
    it(`contatori dell'hero — ${expected.table}`, () => {
      const s = sessions.find((x) => x.table === expected.table);
      expect(HERO_KEYS.map((k) => s?.hero[k])).toEqual(expected.counters);
    });
  }

  it("contatori dell'hero — totale", () => {
    const total = emptyCounters();
    for (const s of sessions) addInto(total, s.hero);
    expect(HERO_KEYS.map((k) => total[k])).toEqual(ref.totals.counters);
  });

  it("contatori postflop coerenti per ogni giocatore e sommati nelle sessioni", () => {
    const byPlayer = new Map<string, Counters>();
    for (const h of hands) {
      for (const [name, c] of Object.entries(handStats(h))) addInto(byPlayer.get(name) ?? byPlayer.set(name, emptyCounters()).get(name)!, c);
    }
    let anyOpp = 0;
    for (const [name, c] of byPlayer) {
      expect(c.foldCbet + c.raiseCbet, name).toBeLessThanOrEqual(c.foldCbetOpp);
      expect(c.cbetTurn, name).toBeLessThanOrEqual(c.cbetTurnOpp);
      expect(c.cbetTurnOpp, name).toBeLessThanOrEqual(c.cbet);
      anyOpp += c.foldCbetOpp + c.cbetTurnOpp;
    }
    expect(anyOpp).toBeGreaterThan(0);
    const total = emptyCounters();
    for (const s of sessions) addInto(total, s.hero);
    const hero = byPlayer.get(ref.hero)!;
    for (const k of ["foldCbetOpp", "foldCbet", "raiseCbet", "cbetTurnOpp", "cbetTurn"] as const) expect(total[k], k).toBe(hero[k]);
  });

  it("steal e fold contro steal coerenti per ogni giocatore e sommati nelle sessioni", () => {
    const byPlayer = new Map<string, Counters>();
    let steals = 0;
    let defences = 0;
    for (const h of hands) {
      let handSteals = 0;
      for (const [name, c] of Object.entries(handStats(h))) {
        addInto(byPlayer.get(name) ?? byPlayer.set(name, emptyCounters()).get(name)!, c);
        handSteals += c.steal;
        // Solo CO, BTN e SB hanno l'occasione di steal; solo SB e BB la difesa.
        if (c.stealOpp) expect(["CO", "BTN", "SB"]).toContain(h.positions[name]);
        if (c.foldToStealOpp) expect(["SB", "BB"]).toContain(h.positions[name]);
        defences += c.foldToStealOpp;
      }
      expect(handSteals).toBeLessThanOrEqual(1);
      steals += handSteals;
    }
    for (const [name, c] of byPlayer) {
      expect(c.steal, name).toBeLessThanOrEqual(c.stealOpp);
      expect(c.foldToSteal, name).toBeLessThanOrEqual(c.foldToStealOpp);
      expect(c.steal, name).toBeLessThanOrEqual(c.pfr);
    }
    expect(steals).toBeGreaterThan(0);
    expect(defences).toBeGreaterThan(0);
    const total = emptyCounters();
    for (const s of sessions) addInto(total, s.hero);
    const hero = byPlayer.get(ref.hero)!;
    for (const k of ["stealOpp", "steal", "foldToStealOpp", "foldToSteal"] as const) expect(total[k], k).toBe(hero[k]);
  });

  it("situazione preflop: la somma delle righe è il risultato dell'hero meno i walk", () => {
    const heroHands = hands.filter((h) => h.players.some((p) => p.name === ref.hero));
    const rows = resultsBySituation(heroHands, ref.hero);
    const walks = heroHands.filter((h) => preflopSituation(h, ref.hero) === null);
    const bb = (list: Hand[]) => list.reduce((s, h) => s + (h.net[ref.hero] ?? 0) / h.bb, 0);
    expect(rows.reduce((s, r) => s + r.hands, 0)).toBe(heroHands.length - walks.length);
    expect(rows.reduce((s, r) => s + r.netBb, 0)).toBeCloseTo(bb(heroHands) - bb(walks), 6);
    // Nei walk l'hero è il BB e non agisce preflop.
    for (const h of walks) {
      expect(h.positions[ref.hero]).toBe("BB");
      expect(h.actions.some((a) => a.street === "PRE" && a.player === ref.hero)).toBe(false);
    }
    expect(new Set(rows.map((r) => r.situation)).size).toBe(4);
  });

  for (const opp of ref.opponents) {
    it(`avversario n. ${ref.opponents.indexOf(opp) + 1}`, () => {
      const total = emptyCounters();
      const seen = new Set<string>();
      for (const h of hands) {
        const c = handStats(h)[opp.name];
        if (!c) continue;
        addInto(total, c);
        seen.add(h.table);
      }
      expect(OPP_KEYS.map((k) => total[k])).toEqual(opp.counters);
      expect([...seen].sort()).toEqual([...opp.tables].sort());
    });
  }

  it("affidabilità del bb/100 (SPEC §6.17)", () => {
    const series = buildResultSeries(sessions, new Map(hands.map((h) => [h.id, h])), ref.hero);
    const results = handResults(series.total);
    expect(results).toHaveLength(ref.totals.hands);
    const ci = winrateConfidence(results)!;
    expect(ci.bb100).toBeCloseTo((100 * ref.totals.netBb) / ref.totals.hands, 9);
    expect(ci.sd100).toBeCloseTo(111.384, 3);
    expect(ci.low).toBeCloseTo(-137.339, 3);
    expect(ci.high).toBeCloseTo(67.802, 3);
    expect(ci.pPositive).toBeCloseTo(0.2532, 4);
    expect(handsForMargin(ci.sd100, 5)).toBe(190_635);
  });

  it("rake pagato (SPEC §6.18)", () => {
    for (const h of hands) {
      const sum = Object.values(rakeShares(h)).reduce((a, b) => a + b, 0);
      expect(sum, h.id).toBe(h.winners.length > 0 ? h.rake : 0);
    }
    expect(heroRake(hands, ref.hero)).toEqual({ hands: 453, rake: 145, rakeBb: 72.5, rakedPots: 55 });
  });

  it("per tipo di avversario, con le etichette automatiche (SPEC §6.19)", () => {
    const counters = countersFor(hands);
    const labelOf = (name: string) => (counters.get(name) ? effectiveLabel(undefined, counters.get(name)!).label : null);
    const byFish = resultsByFishCount(hands, ref.hero, labelOf);
    expect(byFish.reduce((a, r) => a + r.hands, 0)).toBe(ref.totals.hands);
    expect(byFish.reduce((a, r) => a + r.netBb, 0)).toBeCloseTo(ref.totals.netBb, 9);
    const byLabel = resultsByOpponentLabel(hands, ref.hero, labelOf);
    const played = hands.filter((h) => vpipPlayers(h).includes(ref.hero) && vpipPlayers(h).length > 1).length;
    expect(played).toBe(135);
    for (const r of byLabel) expect(r.hands).toBeLessThanOrEqual(played);
    expect(byFish.map((r) => [r.fish, r.hands, r.netBb])).toEqual([[0, 42, -132], [1, 130, 190], [2, 195, -98.5], [3, 86, -117]]);
    expect(byLabel.map((r) => [r.label, r.hands, r.netBb])).toEqual([
      ["Roccia", 6, -160.5], ["Fish", 49, 131.5], ["Balena", 51, -109], [null, 73, 17.5],
    ]);
  });

  it("c-bet per tipo di piatto (SPEC §6.20)", () => {
    const rows = cbetByContext(hands, ref.hero);
    const total = rows.reduce((a, r) => addInto(a, r.counters), emptyCounters());
    const heroTotal = sessions.reduce((a, s) => addInto(a, s.hero), emptyCounters());
    for (const k of ["cbet", "cbetOpp", "cbetTurn", "cbetTurnOpp", "foldCbet", "foldCbetOpp", "raiseCbet"] as const) {
      expect(total[k], k).toBe(heroTotal[k]);
    }
    const limpedFlops = hands.filter((h) => potType(h) === "limped" && h.sawFlop).reduce((a, h) => a + (handStats(h)[ref.hero]?.flops ?? 0), 0);
    expect(total.flops + limpedFlops).toBe(heroTotal.flops);
    expect(limpedFlops).toBe(26);
    expect(rows.map((r) => [r.pot, r.position, ...CBET_KEYS.map((k) => r.counters[k])])).toEqual([
      ["single", "ip", 48, 17, 30, 4, 6, 1, 2, 0],
      ["single", "oop", 55, 14, 23, 4, 9, 11, 14, 0],
      ["threeBet", "ip", 5, 3, 3, 0, 0, 0, 1, 0],
      ["threeBet", "oop", 7, 3, 6, 0, 0, 1, 1, 0],
      ["fourBet", "ip", 0, 0, 0, 0, 0, 0, 0, 0],
      ["fourBet", "oop", 1, 0, 0, 0, 0, 0, 0, 0],
    ]);
    expect(oopCbetNotLower(rows, 20)).toEqual(["single"]);
  });

  it("side pot", () => {
    const { handId, heroNet, heroCollectedLines, sittingOut } = ref.sidePot;
    const h = hands.find((x) => x.id === handId);
    expect(h).toBeDefined();
    expect(h?.net[ref.hero]).toBe(heroNet);
    const collected = (h?.raw.match(new RegExp(`^${ref.hero} collected €`, "gm")) ?? []).length;
    expect(collected).toBe(heroCollectedLines);
    expect(h?.players.some((p) => p.name === sittingOut)).toBe(false);
  });

  it("nome con caratteri speciali", () => {
    const { name, table } = ref.specialName;
    expect(hands.some((h) => h.table === table && h.players.some((p) => p.name === name))).toBe(true);
  });

  it("posizioni in heads-up e a 3 giocatori", () => {
    for (const n of [2, 3]) {
      for (const h of hands.filter((x) => x.players.length === n)) {
        expect(Object.values(h.positions).sort(), h.id).toEqual(n === 2 ? ["BB", "BTN"] : ["BB", "BTN", "SB"]);
      }
    }
  });
});
