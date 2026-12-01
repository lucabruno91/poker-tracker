// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import { WeekStatsTable } from "../src/ui/WeekStats";
import { emptyCounters } from "../src/stats/aggregate";
import type { Counters, Hand, Session } from "../src/types";

afterEach(cleanup);

function fake(date: string, net: number, hero: Partial<Counters>): { session: Session; hand: Hand } {
  const hand = { id: `h-${date}`, playedAt: `${date}T21:00:00`, bb: 2 } as Hand;
  const session: Session = {
    id: `T|${date}`, table: "T", date, handIds: [hand.id],
    heroStart: 0, heroEnd: 0, rebuys: 0, net, hero: { ...emptyCounters(), ...hero },
  };
  return { session, hand };
}

function show(parts: ReturnType<typeof fake>[]) {
  render(<WeekStatsTable sessions={parts.map((p) => p.session)} handsById={new Map(parts.map((p) => [p.hand.id, p.hand]))} />);
}

describe("tabella «Per settimana» delle statistiche", () => {
  it("una riga per settimana dalla più recente, fuori riferimento in rosso, pochi casi tra parentesi", () => {
    show([
      fake("2026-11-24", 200, { hands: 100, vpip: 40, pfr: 20, threeBetOpp: 10, threeBet: 1 }),
      fake("2026-12-01", -100, { hands: 100, vpip: 25, pfr: 20 }),
    ]);
    const table = screen.getByRole("table", { name: "Statistiche per settimana" });
    const rows = within(table).getAllByRole("row").slice(1);
    expect(rows.map((r) => within(r).getAllByRole("cell")[0]!.textContent)).toEqual(["2026-W49", "2026-W48"]);

    const cells = within(rows[1]!).getAllByRole("cell");
    expect(cells.slice(2, 4).map((c) => c.textContent)).toEqual(["100", "+100,0"]);
    // VPIP 40% oltre il 27%: rosso con la freccia.
    expect(cells[4]!.className).toContain("neg");
    expect(cells[4]!.textContent).toBe("40% ↑, troppo alto");
    // PFR 20% nell'intervallo.
    expect(cells[5]!.className).not.toContain("neg");
    expect(cells[5]!.textContent).toBe("20%");
    // 3-bet 10% su 10 casi: fuori, ma con pochi casi si mostra solo il numero.
    expect(cells[6]!.className).not.toContain("neg");
    expect(cells[6]!.textContent).toBe("10% (10)");
    // Steal senza occasioni.
    expect(cells[7]!.textContent).toBe("—");
  });

  it("con una sola settimana non compare", () => {
    show([fake("2026-11-24", 200, { hands: 100 }), fake("2026-11-26", 20, { hands: 10 })]);
    expect(screen.queryByRole("table")).toBeNull();
  });
});
