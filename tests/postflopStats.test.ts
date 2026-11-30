import "fake-indexeddb/auto";
import Dexie from "dexie";
import { afterEach, describe, expect, it } from "vitest";
import { PokerDB } from "../src/db/schema";
import { exportBackup, restoreBackup } from "../src/db/backup";
import { addInto, displayStats, emptyCounters } from "../src/stats/aggregate";
import { handStats } from "../src/stats/handStats";
import { buildSession } from "../src/stats/sessions";
import type { ActionKind, Counters, Hand, Street } from "../src/types";
import { handsOf } from "./helpers";

let nextId = 1;

/**
 * Mano sintetica con azioni su più strade. A rilancia preflop dal BTN, B e C
 * chiamano; `post` sono le azioni dal flop in poi.
 */
function mk(post: [Street, string, ActionKind][], players = ["A", "B"]): Hand {
  const pre: [Street, string, ActionKind][] = [["PRE", "A", "raise"], ...players.slice(1).map((p): [Street, string, ActionKind] => ["PRE", p, "call"])];
  const actions = [...pre, ...post].map(([street, player, kind]) => ({ street, player, kind, ...(kind === "bet" || kind === "raise" || kind === "call" ? { amount: 10 } : {}) }));
  return {
    id: String(nextId++),
    table: "Test",
    maxSeats: 6,
    playedAt: "2026-11-30T20:00:00",
    sb: 1,
    bb: 2,
    buttonSeat: 1,
    players: players.map((name, i) => ({ seat: i + 1, name, stack: 200 })),
    positions: Object.fromEntries(players.map((p, i) => [p, (["BTN", "BB", "SB"] as const)[i]!])),
    heroName: "A",
    heroCards: "Ah Kd",
    board: ["2c", "7d", "9h", "Js"],
    actions,
    net: Object.fromEntries(players.map((p) => [p, 0])),
    invested: {},
    pot: 0,
    sawFlop: true,
    showdown: [],
    winners: [],
    rake: 0,
    raw: "",
  };
}

const NEW_KEYS = ["foldCbetOpp", "foldCbet", "raiseCbet", "cbetTurnOpp", "cbetTurn"] as const;
const pick = (c: Counters | undefined) => NEW_KEYS.map((k) => c?.[k]);

describe("contatori contro la c-bet (SPEC §6.5)", () => {
  it("check, c-bet, fold", () => {
    const s = handStats(mk([["FLOP", "B", "check"], ["FLOP", "A", "bet"], ["FLOP", "B", "fold"]]));
    expect(s.A?.cbet).toBe(1);
    expect(pick(s.B)).toEqual([1, 1, 0, 0, 0]);
    expect(pick(s.A)).toEqual([0, 0, 0, 0, 0]); // niente turn
  });

  it("check-raise contro la c-bet: la c-bet rilanciata non dà l'occasione al turn", () => {
    const s = handStats(mk([
      ["FLOP", "B", "check"], ["FLOP", "A", "bet"], ["FLOP", "B", "raise"], ["FLOP", "A", "call"],
      ["TURN", "B", "check"], ["TURN", "A", "bet"], ["TURN", "B", "fold"],
    ]));
    expect(pick(s.B)).toEqual([1, 0, 1, 0, 0]);
    expect(pick(s.A)).toEqual([0, 0, 0, 0, 0]);
  });

  it("call contro la c-bet e seconda barrel al turn", () => {
    const s = handStats(mk([
      ["FLOP", "B", "check"], ["FLOP", "A", "bet"], ["FLOP", "B", "call"],
      ["TURN", "B", "check"], ["TURN", "A", "bet"], ["TURN", "B", "fold"],
    ]));
    expect(pick(s.B)).toEqual([1, 0, 0, 0, 0]);
    expect(pick(s.A)).toEqual([0, 0, 0, 1, 1]);
  });

  it("al turn l'aggressore fa check: occasione senza c-bet", () => {
    const s = handStats(mk([
      ["FLOP", "B", "check"], ["FLOP", "A", "bet"], ["FLOP", "B", "call"],
      ["TURN", "B", "check"], ["TURN", "A", "check"],
    ]));
    expect(pick(s.A)).toEqual([0, 0, 0, 1, 0]);
  });

  it("al turn punta prima l'altro: niente occasione", () => {
    const s = handStats(mk([
      ["FLOP", "B", "check"], ["FLOP", "A", "bet"], ["FLOP", "B", "call"],
      ["TURN", "B", "bet"], ["TURN", "A", "call"],
    ]));
    expect(pick(s.A)).toEqual([0, 0, 0, 0, 0]);
  });

  it("multiway: chi agisce dopo un raise sulla c-bet non ha l'occasione", () => {
    const s = handStats(mk(
      [["FLOP", "B", "check"], ["FLOP", "C", "check"], ["FLOP", "A", "bet"], ["FLOP", "B", "raise"], ["FLOP", "C", "fold"], ["FLOP", "A", "fold"]],
      ["A", "B", "C"],
    ));
    expect(pick(s.B)).toEqual([1, 0, 1, 0, 0]);
    expect(pick(s.C)).toEqual([0, 0, 0, 0, 0]);
  });

  it("multiway: un call prima non toglie l'occasione al giocatore dopo", () => {
    const s = handStats(mk(
      [["FLOP", "B", "check"], ["FLOP", "C", "check"], ["FLOP", "A", "bet"], ["FLOP", "B", "call"], ["FLOP", "C", "fold"]],
      ["A", "B", "C"],
    ));
    expect(pick(s.B)).toEqual([1, 0, 0, 0, 0]);
    expect(pick(s.C)).toEqual([1, 1, 0, 0, 0]);
  });

  it("niente c-bet (check dell'aggressore o donk bet): nessuna occasione", () => {
    const check = handStats(mk([["FLOP", "B", "check"], ["FLOP", "A", "check"]]));
    expect(pick(check.B)).toEqual([0, 0, 0, 0, 0]);
    const donk = handStats(mk([["FLOP", "B", "bet"], ["FLOP", "A", "call"]]));
    expect(donk.A?.cbetOpp).toBe(0);
    expect(pick(donk.B)).toEqual([0, 0, 0, 0, 0]);
  });
});

describe("statistiche mostrate", () => {
  it("formule", () => {
    const c = { ...emptyCounters(), foldCbetOpp: 10, foldCbet: 4, raiseCbet: 1, cbetTurnOpp: 8, cbetTurn: 4 };
    const d = displayStats(c);
    expect(d.foldCbet).toEqual({ value: 0.4, cases: 10 });
    expect(d.raiseCbet).toEqual({ value: 0.1, cases: 10 });
    expect(d.cbetTurn).toEqual({ value: 0.5, cases: 8 });
  });

  it("addInto tollera contatori salvati senza i campi nuovi", () => {
    const old = { ...emptyCounters() } as Partial<Counters>;
    for (const k of NEW_KEYS) delete old[k];
    const total = addInto(emptyCounters(), old as Counters);
    expect(pick(total)).toEqual([0, 0, 0, 0, 0]);
  });
});

/* --- Sessioni salvate prima dei nuovi contatori */

let n = 0;
const opened: Dexie[] = [];
afterEach(async () => {
  for (const d of opened.splice(0)) await d.delete();
});

const hands = handsOf("example.txt");
const HERO = "HeroPlayer";
/** Sessione come la salvava la versione 3: contatori senza i campi nuovi e un riepilogo. */
function oldSession() {
  const s = buildSession(hands, HERO, "Riepilogo scritto a mano");
  const hero: Partial<Counters> = { ...s.hero };
  for (const k of NEW_KEYS) delete hero[k];
  return { ...s, hero };
}

describe("database versione 4", () => {
  it("l'aggiornamento dalla v3 ricalcola i contatori e conserva i riepiloghi", async () => {
    const name = `v3-${n++}`;
    const v3 = new Dexie(name);
    v3.version(1).stores({ hands: "id, table, playedAt", sessions: "id, date", profiles: "name", settings: "key" });
    v3.version(2).stores({ handNotes: "handId" });
    v3.version(3).stores({ study: "topicId" });
    await v3.open();
    await v3.table("hands").bulkPut(hands);
    await v3.table("sessions").put(oldSession());
    await v3.table("settings").put({ key: "heroName", value: HERO });
    await v3.table("handNotes").put({ handId: hands[0]!.id, tags: ["errore"], updatedAt: "2026-11-30T00:00:00Z" });
    v3.close();

    const v4 = new PokerDB(name);
    await v4.open();
    opened.push(v4);
    expect(v4.verno).toBe(4);
    const [s] = await v4.sessions.toArray();
    expect(s?.summary).toBe("Riepilogo scritto a mano");
    expect(s?.hero).toEqual(buildSession(hands, HERO).hero);
    expect(await v4.handNotes.count()).toBe(1);
  });

  it("il restore «sostituisci» di un backup v3 ricalcola le sessioni", async () => {
    const d = new PokerDB(`restore-${n++}`);
    await d.open();
    opened.push(d);
    const backup = await exportBackup(d);
    await restoreBackup(
      d,
      { ...backup, version: 3, hands, sessions: [oldSession() as never], settings: [{ key: "heroName", value: HERO }] },
      "replace",
    );
    const [s] = await d.sessions.toArray();
    expect(s?.summary).toBe("Riepilogo scritto a mano");
    for (const k of NEW_KEYS) expect(typeof s?.hero[k], k).toBe("number");
  });
});
