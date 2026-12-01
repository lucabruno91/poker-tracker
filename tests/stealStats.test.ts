import "fake-indexeddb/auto";
import Dexie from "dexie";
import { afterEach, describe, expect, it } from "vitest";
import { PokerDB } from "../src/db/schema";
import { displayStats, emptyCounters } from "../src/stats/aggregate";
import { handStats } from "../src/stats/handStats";
import { buildSession } from "../src/stats/sessions";
import type { ActionKind, Counters, Hand, Position } from "../src/types";
import { handsOf } from "./helpers";

let nextId = 1;

/** Mano sintetica a 6 con le sole azioni preflop date; i giocatori si chiamano come la loro posizione. */
function mk(pre: [Position, ActionKind][]): Hand {
  const players: Position[] = ["UTG", "HJ", "CO", "BTN", "SB", "BB"];
  return {
    id: String(nextId++),
    table: "Test",
    maxSeats: 6,
    playedAt: "2026-12-01T20:00:00",
    sb: 1,
    bb: 2,
    buttonSeat: 4,
    players: players.map((name, i) => ({ seat: i + 1, name, stack: 200 })),
    positions: Object.fromEntries(players.map((p) => [p, p])),
    heroName: "BTN",
    heroCards: "Ah Kd",
    board: [],
    actions: pre.map(([player, kind]) => ({ street: "PRE" as const, player, kind, ...(kind === "call" || kind === "raise" ? { amount: 5 } : {}) })),
    net: Object.fromEntries(players.map((p) => [p, 0])),
    invested: {},
    pot: 0,
    sawFlop: false,
    showdown: [],
    winners: [],
    rake: 0,
    raw: "",
  };
}

const KEYS = ["stealOpp", "steal", "foldToStealOpp", "foldToSteal"] as const;
const pick = (c: Counters | undefined) => KEYS.map((k) => c?.[k]);
const FOLDS_TO_BTN: [Position, ActionKind][] = [["UTG", "fold"], ["HJ", "fold"], ["CO", "fold"]];

describe("steal e fold contro steal (SPEC §6.5)", () => {
  it("steal dal BTN, fold del SB e del BB", () => {
    const s = handStats(mk([...FOLDS_TO_BTN, ["BTN", "raise"], ["SB", "fold"], ["BB", "fold"]]));
    expect(pick(s.CO)).toEqual([1, 0, 0, 0]);
    expect(pick(s.BTN)).toEqual([1, 1, 0, 0]);
    expect(pick(s.SB)).toEqual([0, 0, 1, 1]);
    expect(pick(s.BB)).toEqual([0, 0, 1, 1]);
    expect(pick(s.UTG)).toEqual([0, 0, 0, 0]);
  });

  it("3-bet del SB contro lo steal: il BB non ha l'occasione", () => {
    const s = handStats(mk([["UTG", "fold"], ["HJ", "fold"], ["CO", "raise"], ["BTN", "fold"], ["SB", "raise"], ["BB", "fold"], ["CO", "fold"]]));
    expect(pick(s.CO)).toEqual([1, 1, 0, 0]);
    expect(pick(s.BTN)).toEqual([0, 0, 0, 0]); // dopo uno steal non è più un piatto non aperto
    expect(pick(s.SB)).toEqual([0, 0, 1, 0]);
    expect(pick(s.BB)).toEqual([0, 0, 0, 0]);
  });

  it("call del SB contro lo steal: il BB non ha l'occasione", () => {
    const s = handStats(mk([...FOLDS_TO_BTN, ["BTN", "raise"], ["SB", "call"], ["BB", "fold"]]));
    expect(pick(s.SB)).toEqual([0, 0, 1, 0]);
    expect(pick(s.BB)).toEqual([0, 0, 0, 0]);
  });

  it("apertura dal CO dopo un limp: non è uno steal", () => {
    const s = handStats(mk([["UTG", "call"], ["HJ", "fold"], ["CO", "raise"], ["BTN", "fold"], ["SB", "fold"], ["BB", "fold"], ["UTG", "fold"]]));
    for (const p of ["CO", "BTN", "SB", "BB"]) expect(pick(s[p]), p).toEqual([0, 0, 0, 0]);
  });

  it("apertura dall'HJ: non è uno steal e i bui non difendono", () => {
    const s = handStats(mk([["UTG", "fold"], ["HJ", "raise"], ["CO", "fold"], ["BTN", "fold"], ["SB", "fold"], ["BB", "fold"]]));
    for (const p of ["HJ", "CO", "BTN", "SB", "BB"]) expect(pick(s[p]), p).toEqual([0, 0, 0, 0]);
  });

  it("steal del SB contro il BB; il limp del SB non è uno steal", () => {
    const folds: [Position, ActionKind][] = [...FOLDS_TO_BTN, ["BTN", "fold"]];
    const steal = handStats(mk([...folds, ["SB", "raise"], ["BB", "call"]]));
    expect(pick(steal.SB)).toEqual([1, 1, 0, 0]);
    expect(pick(steal.BB)).toEqual([0, 0, 1, 0]);
    const limp = handStats(mk([...folds, ["SB", "call"], ["BB", "check"]]));
    expect(pick(limp.SB)).toEqual([1, 0, 0, 0]);
    expect(pick(limp.BB)).toEqual([0, 0, 0, 0]);
  });

  it("formule", () => {
    const d = displayStats({ ...emptyCounters(), stealOpp: 10, steal: 4, foldToStealOpp: 8, foldToSteal: 6 });
    expect(d.steal).toEqual({ value: 0.4, cases: 10 });
    expect(d.foldToSteal).toEqual({ value: 0.75, cases: 8 });
  });
});

const opened: PokerDB[] = [];
let n = 0;
afterEach(async () => {
  for (const d of opened.splice(0)) await d.delete();
});

describe("database versione 5", () => {
  it("l'aggiornamento dalla v4 aggiunge i contatori di steal e conserva i riepiloghi", async () => {
    const hands = handsOf("example.txt");
    const hero = "HeroPlayer";
    const s = buildSession(hands, hero, "Riepilogo scritto a mano");
    const old: Partial<Counters> = { ...s.hero };
    for (const k of KEYS) delete old[k];

    const name = `v4-${n++}`;
    const v4 = new Dexie(name);
    v4.version(1).stores({ hands: "id, table, playedAt", sessions: "id, date", profiles: "name", settings: "key" });
    v4.version(2).stores({ handNotes: "handId" });
    v4.version(3).stores({ study: "topicId" });
    v4.version(4).stores({});
    await v4.open();
    await v4.table("hands").bulkPut(hands);
    await v4.table("sessions").put({ ...s, hero: old });
    await v4.table("settings").put({ key: "heroName", value: hero });
    v4.close();

    const v5 = new PokerDB(name);
    await v5.open();
    opened.push(v5);
    expect(v5.verno).toBe(5);
    const [saved] = await v5.sessions.toArray();
    expect(saved?.summary).toBe("Riepilogo scritto a mano");
    expect(saved?.hero).toEqual(buildSession(hands, hero).hero);
    for (const k of KEYS) expect(typeof saved?.hero[k], k).toBe("number");
  });
});
