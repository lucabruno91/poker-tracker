// @vitest-environment jsdom
import "fake-indexeddb/auto";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { SessionCalendar } from "../src/ui/screens/SessionsScreen";
import { emptyCounters } from "../src/stats/aggregate";
import type { Hand, Session } from "../src/types";

afterEach(() => {
  cleanup();
  window.location.hash = "";
});

function fake(table: string, date: string, net: number, hands: number): { session: Session; hand: Hand } {
  const hand = { id: `${table}-${date}`, playedAt: `${date}T21:00:00`, bb: 2 } as Hand;
  const session: Session = {
    id: `${table}|${date}`, table, date, handIds: [hand.id],
    heroStart: 0, heroEnd: 0, rebuys: 0, net, hero: { ...emptyCounters(), hands },
  };
  return { session, hand };
}

const parts = [
  fake("Tavolo Uno", "2026-10-30", 30, 20),
  fake("Tavolo Uno", "2026-11-24", 100, 40),
  fake("Tavolo Due", "2026-11-24", -40, 30),
  fake("Tavolo Uno", "2026-11-25", -60, 50),
];
const sessions = parts.map((p) => p.session);
const data = { handsById: new Map(parts.map((p) => [p.hand.id, p.hand])) };

const show = (query: string) =>
  render(<SessionCalendar sessions={sessions} data={data} query={query} today="2026-11-30" />);

describe("SessionCalendar", () => {
  it("senza query mostra il mese dell'ultima sessione, con i giorni colorati", () => {
    show("");
    expect(screen.getByRole("heading", { name: "Novembre 2026" })).toBeTruthy();
    const win = screen.getByRole("button", { name: /^24\/11\/2026: \+30,0 bb, 2 sessioni/ });
    expect(win.className).toContain("win");
    const loss = screen.getByRole("button", { name: /^25\/11\/2026: −30,0 bb/ });
    expect(loss.className).toContain("loss");
    expect(screen.queryByRole("button", { name: /^30\/10\/2026/ })).toBeNull();
  });

  it("clic su un giorno e frecce: aggiornano la query", () => {
    show("mese=2026-11");
    fireEvent.click(screen.getByRole("button", { name: /^24\/11\/2026/ }));
    expect(window.location.hash).toBe("#/sessioni?mese=2026-11&giorno=2026-11-24");
    fireEvent.click(screen.getByRole("button", { name: "Mese precedente" }));
    expect(window.location.hash).toBe("#/sessioni?mese=2026-10");
  });

  it("giorno selezionato: le sue sessioni e la settimana evidenziata", () => {
    show("mese=2026-11&giorno=2026-11-24");
    expect(screen.getByRole("button", { name: /^24\/11\/2026/ }).getAttribute("aria-pressed")).toBe("true");
    const heading = screen.getByRole("heading", { name: "Sessioni del 24/11/2026" });
    const card = heading.closest(".card") as HTMLElement;
    expect(within(card).getByRole("link", { name: "Tavolo Uno" })).toBeTruthy();
    expect(within(card).getByRole("link", { name: "Tavolo Due" })).toBeTruthy();
    const week = screen.getByRole("cell", { name: "2026-W48" }).closest("tr") as HTMLElement;
    expect(week.className).toBe("cal-week-sel");
    // 2 giorni, 120 mani, 0 bb.
    expect(within(week).getByText("120")).toBeTruthy();
  });

  it("tabella settimanale dalla più recente, con bb/100", () => {
    show("mese=2026-11");
    const rows = screen.getAllByRole("row").filter((r) => /W\d\d/.test(r.textContent ?? ""));
    expect(rows.map((r) => r.querySelector("td")?.textContent)).toEqual(["2026-W48", "2026-W44"]);
    expect(rows[1]?.textContent).toContain("+75,0");
  });
});
