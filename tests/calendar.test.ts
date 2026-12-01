import { describe, expect, it } from "vitest";
import { addMonths, byDay, byWeek, isoWeek, monthGrid, statsByWeek, weekday } from "../src/stats/calendar";
import { emptyCounters } from "../src/stats/aggregate";
import type { Hand, Session } from "../src/types";
import { href, parseRoute } from "../src/ui/router";

/** Sessione finta (solo i campi usati da byDay) con la prima mano allo stake indicato. */
function fake(id: string, date: string, net: number, hands: number, bb = 2): { session: Session; hand: Hand } {
  const hand = { id: `${id}-0`, playedAt: `${date}T21:00:00`, bb } as Hand;
  const session: Session = {
    id, table: id, date, handIds: [hand.id],
    heroStart: 0, heroEnd: 0, rebuys: 0, net, hero: { ...emptyCounters(), hands },
  };
  return { session, hand };
}

function days(parts: ReturnType<typeof fake>[]) {
  const byId = new Map(parts.map((p) => [p.hand.id, p.hand]));
  return byDay(parts.map((p) => p.session), byId);
}

describe("isoWeek", () => {
  it("settimana in mezzo all'anno", () => {
    expect(isoWeek("2026-11-24")).toEqual({ year: 2026, week: 48, id: "2026-W48" });
  });

  it("capodanno di giovedì: il 1° gennaio è nella settimana 1, il lunedì prima anche", () => {
    expect(isoWeek("2026-01-01").id).toBe("2026-W01");
    expect(isoWeek("2025-12-29").id).toBe("2026-W01");
    expect(isoWeek("2025-12-28").id).toBe("2025-W52");
  });

  it("anni con 53 settimane: i primi giorni di gennaio restano nell'anno prima", () => {
    expect(isoWeek("2020-12-31").id).toBe("2020-W53");
    expect(isoWeek("2021-01-03").id).toBe("2020-W53");
    expect(isoWeek("2021-01-04").id).toBe("2021-W01");
    expect(isoWeek("2027-01-01").id).toBe("2026-W53");
    expect(isoWeek("2027-01-04").id).toBe("2027-W01");
  });

  it("fine dicembre nella settimana 1 dell'anno dopo", () => {
    expect(isoWeek("2024-12-29").id).toBe("2024-W52");
    expect(isoWeek("2024-12-30")).toEqual({ year: 2025, week: 1, id: "2025-W01" });
  });

  it("weekday: lunedì 0, domenica 6", () => {
    expect(weekday("2026-11-23")).toBe(0);
    expect(weekday("2026-11-29")).toBe(6);
  });
});

describe("byDay", () => {
  it("somma le sessioni dello stesso giorno, ognuna con il suo bb", () => {
    const d = days([
      fake("A", "2026-11-25", 100, 40),
      fake("B", "2026-11-24", -40, 20),
      fake("C", "2026-11-24", 50, 30, 5),
    ]);
    expect(d).toEqual([
      { date: "2026-11-24", sessionIds: ["B", "C"], hands: 50, net: 10, netBb: -10 },
      { date: "2026-11-25", sessionIds: ["A"], hands: 40, net: 100, netBb: 50 },
    ]);
  });

  it("nessuna sessione: nessun giorno", () => {
    expect(byDay([], new Map())).toEqual([]);
  });
});

describe("byWeek", () => {
  it("raggruppa per settimana ISO con bb/100", () => {
    const w = byWeek(days([
      fake("A", "2026-11-23", 100, 50),
      fake("B", "2026-11-29", -20, 50),
      fake("C", "2026-11-30", -10, 10),
    ]));
    expect(w).toHaveLength(2);
    expect(w[0]).toEqual({
      id: "2026-W48", year: 2026, week: 48, start: "2026-11-23", end: "2026-11-29",
      days: 2, hands: 100, net: 80, netBb: 40, bbPer100: 40,
    });
    expect(w[1]).toMatchObject({ id: "2026-W49", start: "2026-11-30", days: 1, bbPer100: -50 });
  });

  it("a cavallo di capodanno: una sola settimana con giorni di due anni", () => {
    const w = byWeek(days([
      fake("A", "2026-12-30", 20, 10),
      fake("B", "2027-01-02", 40, 10),
      fake("C", "2027-01-04", 10, 10),
    ]));
    expect(w.map((x) => [x.id, x.start, x.end, x.days])).toEqual([
      ["2026-W53", "2026-12-28", "2027-01-03", 2],
      ["2027-W01", "2027-01-04", "2027-01-10", 1],
    ]);
  });

  it("settimana 1 che inizia a dicembre", () => {
    const w = byWeek(days([fake("A", "2025-12-29", 2, 1), fake("B", "2026-01-01", 2, 1)]));
    expect(w).toHaveLength(1);
    expect(w[0]).toMatchObject({ id: "2026-W01", year: 2026, start: "2025-12-29", end: "2026-01-04", days: 2 });
  });

  it("settimana senza mani: bb/100 nullo", () => {
    expect(byWeek(days([fake("A", "2026-11-24", 0, 0)]))[0]?.bbPer100).toBeNull();
  });
});

describe("indirizzo del calendario", () => {
  it("mese e giorno nella query della pagina Sessioni", () => {
    expect(parseRoute("#/sessioni?mese=2026-11&giorno=2026-11-24")).toEqual({
      name: "sessions", query: "mese=2026-11&giorno=2026-11-24",
    });
    expect(parseRoute(href.sessions())).toEqual({ name: "sessions", query: "" });
    expect(href.sessions("mese=2026-11")).toBe("#/sessioni?mese=2026-11");
  });
});

describe("mesi", () => {
  it("addMonths attraversa gli anni", () => {
    expect(addMonths("2026-12", 1)).toBe("2027-01");
    expect(addMonths("2026-01", -1)).toBe("2025-12");
    expect(addMonths("2026-11", -13)).toBe("2025-10");
  });

  it("monthGrid: righe da lunedì, caselle vuote fuori dal mese", () => {
    const g = monthGrid("2026-11"); // 1° novembre 2026 è domenica
    expect(g).toHaveLength(6);
    expect(g[0]).toEqual([null, null, null, null, null, null, "2026-11-01"]);
    expect(g[5]).toEqual(["2026-11-30", null, null, null, null, null, null]);
    expect(g.flat().filter(Boolean)).toHaveLength(30);
  });

  it("monthGrid: febbraio che inizia di lunedì", () => {
    const g = monthGrid("2027-02");
    expect(g).toHaveLength(4);
    expect(g[0]?.[0]).toBe("2027-02-01");
    expect(g[3]?.[6]).toBe("2027-02-28");
  });
});

describe("statsByWeek (statistiche per settimana)", () => {
  function withCounters(id: string, date: string, net: number, counters: Partial<Session["hero"]>, bb = 2) {
    const p = fake(id, date, net, counters.hands ?? 0, bb);
    p.session.hero = { ...emptyCounters(), ...counters };
    return p;
  }

  it("somma i contatori per settimana ISO, dalla più recente, anche a cavallo di due mesi", () => {
    const parts = [
      withCounters("a", "2026-11-24", 100, { hands: 50, vpip: 10, steal: 2, stealOpp: 5 }),
      withCounters("b", "2026-11-30", -40, { hands: 30, vpip: 9, steal: 1, stealOpp: 4 }),
      withCounters("c", "2026-12-03", 60, { hands: 20, vpip: 5, steal: 3, stealOpp: 3 }, 5),
      withCounters("d", "2026-11-26", 20, { hands: 50, vpip: 15 }),
    ];
    const byId = new Map(parts.map((p) => [p.hand.id, p.hand]));
    const weeks = statsByWeek(parts.map((p) => p.session), byId);
    expect(weeks.map((w) => w.id)).toEqual(["2026-W49", "2026-W48"]);
    const [w49, w48] = weeks;
    // La W49 va da lunedì 30 novembre a domenica 6 dicembre.
    expect([w49!.start, w49!.end]).toEqual(["2026-11-30", "2026-12-06"]);
    expect([w49!.counters.hands, w49!.counters.vpip, w49!.counters.steal, w49!.counters.stealOpp]).toEqual([50, 14, 4, 7]);
    // −40 cent a bb 2 = −20 bb; +60 a bb 5 = +12 bb.
    expect(w49!.netBb).toBeCloseTo(-8);
    expect(w49!.bbPer100).toBeCloseTo(-16);
    expect([w48!.counters.hands, w48!.counters.vpip]).toEqual([100, 25]);
    expect(w48!.bbPer100).toBeCloseTo(60);
  });

  it("nessuna sessione, nessuna settimana", () => {
    expect(statsByWeek([], new Map())).toEqual([]);
  });
});
