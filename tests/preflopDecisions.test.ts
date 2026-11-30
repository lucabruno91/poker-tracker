import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseHand } from "../src/parser/parseHand";
import { splitHands } from "../src/parser/splitHands";
import {
  decisionOutcomeOfHand,
  decisionsByWeek,
  preflopDecisions,
  preflopSpots,
  summarizeDecisions,
  type PreflopDecision,
} from "../src/stats/preflopDecisions";
import { describeHandFilter, filterHands, handQuery, parseHandQuery, type HandFilter } from "../src/stats/handFilters";
import type { ActionKind, Hand } from "../src/types";
import { HERO, mk, SIX, table } from "./preflopHands";

const one = (h: Hand): PreflopDecision => {
  const d = preflopDecisions(h, HERO);
  expect(d).toHaveLength(1);
  return d[0]!;
};
const brief = (d: PreflopDecision) => [d.spot.kind, d.spot.key, d.hand, d.action, d.freq, d.outcome];

describe("preflopSpots: spot riconosciuti", () => {
  it("apertura: fold fino all'hero", () => {
    const h = mk(table("CO"), [["U", "fold"], ["H", "fold"], [HERO, "raise"], ["B", "fold"], ["S", "fold"], ["G", "fold"]]);
    expect(preflopSpots(h, HERO).map((s) => [s.kind, s.mode, s.key, s.position])).toEqual([["open", "apertura", "CO", "CO"]]);
  });

  it("apertura da UTG: nessuna azione prima", () => {
    const h = mk(table("UTG"), [[HERO, "fold"], ["H", "fold"], ["C", "fold"], ["B", "fold"], ["S", "fold"]]);
    expect(preflopSpots(h, HERO).map((s) => s.key)).toEqual(["UTG"]);
  });

  it("il BB che non agisce non ha spot", () => {
    const h = mk(table("BB"), [["U", "fold"], ["H", "fold"], ["C", "fold"], ["B", "fold"], ["S", "fold"]]);
    expect(preflopSpots(h, HERO)).toEqual([]);
  });

  it("BB contro il limp del SB", () => {
    const h = mk(table("BB"), [["U", "fold"], ["H", "fold"], ["C", "fold"], ["B", "fold"], ["S", "call"], [HERO, "check"]]);
    expect(preflopSpots(h, HERO).map((s) => [s.kind, s.mode, s.key])).toEqual([["limp", "apertura", "BB_LIMP"]]);
  });

  it("contro un rilancio: chiave posizione dell'hero + rilanciatore", () => {
    const h = mk(table("BB"), [["U", "fold"], ["H", "fold"], ["C", "fold"], ["B", "raise"], ["S", "fold"], [HERO, "call"]]);
    expect(preflopSpots(h, HERO).map((s) => [s.kind, s.mode, s.key])).toEqual([["facing", "facing", "BB_BTN"]]);
  });

  it("SB contro la 3-bet del BB: apertura e reazione", () => {
    const h = mk(table("SB"), [["U", "fold"], ["H", "fold"], ["C", "fold"], ["B", "fold"], [HERO, "raise"], ["G", "raise"], [HERO, "call"]]);
    expect(preflopSpots(h, HERO).map((s) => [s.kind, s.mode, s.key])).toEqual([
      ["open", "apertura", "SB"],
      ["react3", "react3", "SB_BB"],
    ]);
  });

  it("tavolo corto: il CO apre dopo il fold di chi c'è", () => {
    const h = mk({ X: "CO", [HERO]: "BTN", Y: "SB", Z: "BB" }, [["X", "fold"], [HERO, "raise"], ["Y", "fold"], ["Z", "fold"]]);
    expect(preflopSpots(h, HERO).map((s) => s.key)).toEqual(["BTN"]);
  });
});

describe("preflopSpots: spot esclusi", () => {
  it("limp prima del rilancio", () => {
    const h = mk(table("BB"), [["U", "call"], ["H", "fold"], ["C", "fold"], ["B", "raise"], ["S", "fold"], [HERO, "call"]]);
    expect(preflopSpots(h, HERO)).toEqual([]);
  });

  it("cold call prima dell'hero (squeeze)", () => {
    const h = mk(table("BB"), [["U", "fold"], ["H", "fold"], ["C", "raise"], ["B", "call"], ["S", "fold"], [HERO, "fold"]]);
    expect(preflopSpots(h, HERO)).toEqual([]);
  });

  it("3-bet prima dell'hero", () => {
    const h = mk(table("BB"), [["U", "fold"], ["H", "fold"], ["C", "raise"], ["B", "raise"], ["S", "fold"], [HERO, "fold"]]);
    expect(preflopSpots(h, HERO)).toEqual([]);
  });

  it("il BB contro il limp di un altro giocatore", () => {
    const h = mk(table("BB"), [["U", "fold"], ["H", "fold"], ["C", "fold"], ["B", "call"], ["S", "fold"], [HERO, "check"]]);
    expect(preflopSpots(h, HERO)).toEqual([]);
  });

  it("3-bet dopo un limp del SB: non è la tabella del SB contro il BB", () => {
    const h = mk(table("SB"), [["U", "fold"], ["H", "fold"], ["C", "fold"], ["B", "fold"], [HERO, "call"], ["G", "raise"], [HERO, "fold"]]);
    expect(preflopSpots(h, HERO).map((s) => s.kind)).toEqual(["open"]);
  });

  it("3-bet sull'apertura di un'altra posizione: tabella non da solver", () => {
    const h = mk(table("BTN"), [["U", "fold"], ["H", "fold"], ["C", "fold"], [HERO, "raise"], ["S", "fold"], ["G", "raise"], [HERO, "call"]]);
    expect(preflopSpots(h, HERO).map((s) => s.kind)).toEqual(["open"]);
  });

  it("rilanciatore fuori da FACING_OPENERS (EP)", () => {
    const h = mk({ E: "EP", [HERO]: "HJ", S: "SB", G: "BB" }, [["E", "raise"], [HERO, "fold"], ["S", "fold"], ["G", "fold"]]);
    expect(preflopSpots(h, HERO)).toEqual([]);
  });

  it("hero in EP", () => {
    const h = mk({ [HERO]: "EP", S: "SB", G: "BB" }, [[HERO, "raise"], ["S", "fold"], ["G", "fold"]]);
    expect(preflopSpots(h, HERO)).toEqual([]);
  });

  it("senza carte dell'hero o senza hero", () => {
    expect(preflopSpots(mk(table("CO"), [["U", "fold"], ["H", "fold"], [HERO, "raise"]], null), HERO)).toEqual([]);
    expect(preflopSpots(mk(SIX, [["U", "raise"]]), HERO)).toEqual([]);
  });
});

describe("preflopDecisions: frequenza ed esito", () => {
  const openHJ = (cards: string, kind: ActionKind) => one(mk(table("HJ"), [["U", "fold"], [HERO, kind]], cards));

  it("apertura HJ (celle campione della SPEC §13.4)", () => {
    expect(brief(openHJ("5c 5d", "raise"))).toEqual(["open", "HJ", "55", "raise", 48, "mixed"]);
    expect(brief(openHJ("5c 5d", "fold"))).toEqual(["open", "HJ", "55", "fold", 52, "mixed"]);
    expect(brief(openHJ("Kh 4h", "raise"))).toEqual(["open", "HJ", "K4s", "raise", 100, "inline"]);
    expect(brief(openHJ("Kh 4h", "fold"))).toEqual(["open", "HJ", "K4s", "fold", 0, "deviation"]);
    expect(brief(openHJ("9s 8s", "raise"))).toEqual(["open", "HJ", "98s", "raise", 0, "deviation"]);
    expect(brief(openHJ("9s 8s", "fold"))).toEqual(["open", "HJ", "98s", "fold", 100, "inline"]);
    expect(brief(openHJ("9s 8s", "call"))).toEqual(["open", "HJ", "98s", "call", 0, "deviation"]);
  });

  it("etichette della tabella e dell'azione", () => {
    const d = openHJ("5c 5d", "fold");
    expect(d.chartLabel).toBe("Rilancia 48%");
    expect(d.actionLabel).toBe("fold");
    expect(d.spot.label).toBe("HJ, apertura");
    expect(openHJ("Kh 4h", "raise").actionLabel).toBe("rilancia");
  });

  it("apertura SB: rilancio e limp", () => {
    const sb = (cards: string, kind: ActionKind) =>
      one(mk(table("SB"), [["U", "fold"], ["H", "fold"], ["C", "fold"], ["B", "fold"], [HERO, kind]], cards));
    expect(brief(sb("Th 5h", "call"))).toEqual(["open", "SB", "T5s", "call", 100, "inline"]);
    expect(sb("Th 5h", "call").actionLabel).toBe("limp");
    expect(brief(sb("Ah 8h", "call"))).toEqual(["open", "SB", "A8s", "call", 50, "mixed"]);
    expect(brief(sb("Qh 8d", "fold"))).toEqual(["open", "SB", "Q8o", "fold", 46, "mixed"]);
    expect(brief(sb("Qh 8d", "raise"))).toEqual(["open", "SB", "Q8o", "raise", 0, "deviation"]);
    expect(brief(sb("9h 4h", "call"))).toEqual(["open", "SB", "94s", "call", 0, "deviation"]);
  });

  it("BB contro il limp del SB: il resto è check, non fold", () => {
    const bb = (cards: string, kind: ActionKind) =>
      one(mk(table("BB"), [["U", "fold"], ["H", "fold"], ["C", "fold"], ["B", "fold"], ["S", "call"], [HERO, kind]], cards));
    expect(brief(bb("Ah 6h", "check"))).toEqual(["limp", "BB_LIMP", "A6s", "check", 54, "mixed"]);
    expect(brief(bb("Ah 6h", "raise"))).toEqual(["limp", "BB_LIMP", "A6s", "raise", 46, "mixed"]);
    expect(brief(bb("7h 2d", "check"))).toEqual(["limp", "BB_LIMP", "72o", "check", 100, "inline"]);
    expect(brief(bb("7h 2d", "raise"))).toEqual(["limp", "BB_LIMP", "72o", "raise", 0, "deviation"]);
    expect(bb("7h 2d", "check").spot.label).toBe("BB contro il limp del SB");
  });

  it("contro un rilancio", () => {
    const hj = (cards: string, kind: ActionKind) => one(mk(table("HJ"), [["U", "raise"], [HERO, kind]], cards));
    expect(brief(hj("Ah Qh", "call"))).toEqual(["facing", "HJ_UTG", "AQs", "call", 39, "mixed"]);
    expect(brief(hj("Ah Qh", "fold"))).toEqual(["facing", "HJ_UTG", "AQs", "fold", 0, "deviation"]);
    expect(brief(hj("Ah Th", "fold"))).toEqual(["facing", "HJ_UTG", "ATs", "fold", 19, "mixed"]);
    expect(brief(hj("Qh Jh", "call"))).toEqual(["facing", "HJ_UTG", "QJs", "call", 0, "deviation"]);
    expect(brief(hj("As Ad", "raise"))).toEqual(["facing", "HJ_UTG", "AA", "raise", 100, "inline"]);
    expect(hj("As Ad", "raise").actionLabel).toBe("3-bet");
    expect(hj("As Ad", "raise").spot.label).toBe("HJ contro il rilancio di UTG");

    const bbSb = one(mk(table("BB"), [["U", "fold"], ["H", "fold"], ["C", "fold"], ["B", "fold"], ["S", "raise"], [HERO, "raise"]], "Ah 2h"));
    expect(brief(bbSb)).toEqual(["facing", "BB_SB", "A2s", "raise", 49, "mixed"]);
    expect(bbSb.chartLabel).toBe("3-bet 49% · Call 51%");
  });

  it("SB contro la 3-bet del BB", () => {
    const react = (cards: string, kind: ActionKind) =>
      preflopDecisions(
        mk(table("SB"), [["U", "fold"], ["H", "fold"], ["C", "fold"], ["B", "fold"], [HERO, "raise"], ["G", "raise"], [HERO, kind]], cards),
        HERO,
      )[1]!;
    expect(brief(react("Th Td", "raise"))).toEqual(["react3", "SB_BB", "TT", "raise", 100, "inline"]);
    expect(react("Th Td", "raise").actionLabel).toBe("4-bet");
    expect(brief(react("Kh Qh", "call"))).toEqual(["react3", "SB_BB", "KQs", "call", 100, "inline"]);
    expect(brief(react("9h 9d", "call"))).toEqual(["react3", "SB_BB", "99", "call", 51, "mixed"]);
    expect(brief(react("9h 9d", "fold"))).toEqual(["react3", "SB_BB", "99", "fold", 0, "deviation"]);
    expect(react("9h 9d", "fold").spot.label).toBe("SB contro la 3-bet del BB");
  });
});

describe("esito della mano e riepilogo", () => {
  const sbOpen3bet = (cards: string, second: ActionKind) =>
    mk(table("SB"), [["U", "fold"], ["H", "fold"], ["C", "fold"], ["B", "fold"], [HERO, "raise"], ["G", "raise"], [HERO, second]], cards);

  it("l'esito della mano è il peggiore tra le sue decisioni", () => {
    expect(decisionOutcomeOfHand(sbOpen3bet("Th Td", "raise"), HERO)).toBe("mixed"); // TT: apertura 93%, 4-bet 100%
    expect(decisionOutcomeOfHand(sbOpen3bet("Th Td", "fold"), HERO)).toBe("deviation");
    expect(decisionOutcomeOfHand(mk(table("HJ"), [["U", "fold"], [HERO, "raise"]], "Kh 4h"), HERO)).toBe("inline");
    expect(decisionOutcomeOfHand(mk(SIX, [["U", "raise"]]), HERO)).toBeNull();
  });

  it("summarizeDecisions: per spot e posizione, in ordine", () => {
    const hands = [
      mk(table("HJ"), [["U", "fold"], [HERO, "raise"]], "Kh 4h"), // in linea
      mk(table("HJ"), [["U", "fold"], [HERO, "raise"]], "5c 5d"), // mista
      mk(table("HJ"), [["U", "fold"], [HERO, "raise"]], "9s 8s"), // deviazione
      mk(table("UTG"), [[HERO, "fold"]], "7h 2d"), // in linea
      mk(table("BB"), [["U", "raise"], ["H", "fold"], ["C", "fold"], ["B", "fold"], ["S", "fold"], [HERO, "fold"]], "7h 2d"),
      sbOpen3bet("Th Td", "fold"), // apertura mista, reazione deviazione
      mk(SIX, [["U", "raise"]]), // senza hero
    ];
    const rows = summarizeDecisions(hands, HERO).map((r) => [r.kind, r.position, r.hands, r.inline, r.mixed, r.deviation]);
    expect(rows).toEqual([
      ["open", "UTG", 1, 1, 0, 0],
      ["open", "HJ", 3, 1, 1, 1],
      ["open", "SB", 1, 0, 1, 0],
      ["facing", "BB", 1, 1, 0, 0], // 72o contro UTG: fold
      ["react3", "SB", 1, 0, 0, 1],
    ]);
  });
});

/* --- Mani reali (fixture fuori da git: senza i file questi test vengono saltati) */

const DIR = join(__dirname, "..", "fixtures");
const REF_FILE = join(DIR, "reference.json");
const files = existsSync(DIR) ? readdirSync(DIR).filter((f) => f.endsWith(".txt")) : [];
const enabled = files.length > 0 && existsSync(REF_FILE);

describe.skipIf(!enabled)("deviazioni dal solver sulle mani reali", () => {
  const hero = enabled ? (JSON.parse(readFileSync(REF_FILE, "utf8")) as { hero: string }).hero : "";
  const hands = files.flatMap((f) =>
    splitHands(readFileSync(join(DIR, f), "utf8")).flatMap((t) => {
      const r = parseHand(t);
      return r.ok ? [r.hand] : [];
    }),
  );
  const decisions = hands.flatMap((h) => preflopDecisions(h, hero));

  it("trova decisioni in tutti i tipi di spot dell'hero", () => {
    expect(decisions.length).toBeGreaterThan(0);
    expect(new Set(decisions.map((d) => d.spot.kind)).has("open")).toBe(true);
    expect(new Set(decisions.map((d) => d.spot.kind)).has("facing")).toBe(true);
  });

  it("frequenze ed esiti coerenti", () => {
    for (const d of decisions) {
      expect(d.freq).toBeGreaterThanOrEqual(0);
      expect(d.freq).toBeLessThanOrEqual(100);
      expect(d.outcome).toBe(d.freq === 100 ? "inline" : d.freq === 0 ? "deviation" : "mixed");
    }
  });

  it("le decisioni seguono le azioni dell'hero", () => {
    for (const h of hands) {
      for (const d of preflopDecisions(h, hero)) {
        const a = h.actions[d.spot.actionIndex]!;
        expect(a.player, h.id).toBe(hero);
        expect(a.street, h.id).toBe("PRE");
      }
    }
  });

  it("il riepilogo conta ogni decisione una volta", () => {
    const rows = summarizeDecisions(hands, hero);
    const total = rows.reduce((a, r) => a + r.hands, 0);
    expect(total).toBe(decisions.length);
    for (const r of rows) expect(r.inline + r.mixed + r.deviation).toBe(r.hands);
  });

  it("le settimane sommano al totale delle decisioni", () => {
    const weeks = decisionsByWeek(hands, hero);
    expect(weeks.reduce((a, w) => a + w.decisions, 0)).toBe(decisions.length);
    expect(weeks.reduce((a, w) => a + w.deviation, 0)).toBe(decisions.filter((d) => d.outcome === "deviation").length);
    expect(weeks.map((w) => w.id)).toEqual([...weeks.map((w) => w.id)].sort());
  });
});

describe("filtro della lista Mani", () => {
  const kh4h = mk(table("HJ"), [["U", "fold"], [HERO, "raise"]], "Kh 4h"); // in linea
  const five = mk(table("HJ"), [["U", "fold"], [HERO, "raise"]], "5c 5d"); // mista
  const dev = mk(table("BB"), [["U", "raise"], ["H", "fold"], ["C", "fold"], ["B", "fold"], ["S", "fold"], [HERO, "call"]], "7h 2d"); // deviazione
  const none = mk(table("BB"), [["U", "fold"], ["H", "fold"], ["C", "fold"], ["B", "fold"], ["S", "fold"]], "7h 2d"); // nessuno spot
  const all = [kh4h, five, dev, none];
  const ids = (f: Partial<HandFilter>) => filterHands(all, HERO, { sort: "recent", ...f }).map((h) => h.id).sort();
  const idsOf = (...hs: Hand[]) => hs.map((h) => h.id).sort();

  it("per esito e per spot", () => {
    expect(ids({})).toEqual(idsOf(...all));
    expect(ids({ preflop: "solver" })).toEqual(idsOf(kh4h, five, dev));
    expect(ids({ preflop: "inline" })).toEqual(idsOf(kh4h));
    expect(ids({ preflop: "mixed" })).toEqual(idsOf(five));
    expect(ids({ preflop: "deviation" })).toEqual(idsOf(dev));
    expect(ids({ spot: "facing" })).toEqual(idsOf(dev));
    expect(ids({ spot: "open", preflop: "deviation" })).toEqual([]);
  });

  it("URL e descrizione", () => {
    const f: HandFilter = { sort: "recent", position: "BB", preflop: "deviation", spot: "facing" };
    expect(handQuery(f)).toBe("pos=BB&preflop=deviazioni&spot=rilancio");
    expect(parseHandQuery(handQuery(f))).toEqual(f);
    expect(parseHandQuery("preflop=boh&spot=boh")).toEqual({ sort: "recent" });
    expect(describeHandFilter(f)).toBe("BB, deviazioni preflop, spot contro un rilancio");
    expect(handQuery({ sort: "recent", preflop: "solver" })).toBe("preflop=solver");
    expect(handQuery({ sort: "recent", preflop: "inline", spot: "react3" })).toBe("preflop=in-linea&spot=3bet");
  });
});

describe("decisionsByWeek", () => {
  const at = (cards: string, playedAt: string) => mk(table("HJ"), [["U", "fold"], [HERO, "raise"]], cards, playedAt);

  it("settimane ISO dal lunedì, dalla più vecchia", () => {
    const hands = [
      at("Kh 4h", "2026-11-23T21:00:00"), // lunedì W48: in linea
      at("9s 8s", "2026-11-29T23:30:00"), // domenica W48: deviazione
      at("5c 5d", "2026-11-30T00:10:00"), // lunedì W49: mista
      at("9s 8s", "2026-12-01T20:00:00"), // W49: deviazione
      at("Kh 4h", "2026-11-10T20:00:00"), // W46
    ];
    const rows = decisionsByWeek(hands, HERO).map((w) => [w.id, w.start, w.end, w.decisions, w.inline, w.mixed, w.deviation]);
    expect(rows).toEqual([
      ["2026-W46", "2026-11-09", "2026-11-15", 1, 1, 0, 0],
      ["2026-W48", "2026-11-23", "2026-11-29", 2, 1, 0, 1],
      ["2026-W49", "2026-11-30", "2026-12-06", 2, 0, 1, 1],
    ]);
  });

  it("cambio d'anno ISO: il 31/12/2024 è nella 2025-W01", () => {
    const rows = decisionsByWeek([at("Kh 4h", "2024-12-31T20:00:00"), at("Kh 4h", "2025-01-02T20:00:00")], HERO);
    expect(rows.map((w) => [w.id, w.start, w.decisions])).toEqual([["2025-W01", "2024-12-30", 2]]);
  });

  it("conta ogni decisione: la mano del SB con apertura e 3-bet vale due", () => {
    const h = mk(table("SB"), [["U", "fold"], ["H", "fold"], ["C", "fold"], ["B", "fold"], [HERO, "raise"], ["G", "raise"], [HERO, "fold"]], "Th Td");
    expect(decisionsByWeek([h], HERO).map((w) => [w.decisions, w.mixed, w.deviation])).toEqual([[2, 1, 1]]);
    expect(decisionsByWeek([mk(SIX, [["U", "raise"]])], HERO)).toEqual([]);
  });
});
