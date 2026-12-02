// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import { resultsByFishCount, resultsByOpponentLabel, weakOpponents } from "../src/stats/opponentTypes";
import { OpponentTypeTables } from "../src/ui/OpponentTypeTables";
import type { Action, Hand, Label } from "../src/types";

afterEach(cleanup);

/** Mano senza flop: `vpip` sono i giocatori che chiamano preflop, gli altri foldano. */
function hand(id: string, seated: string[], vpip: string[], heroNet: number, bb = 2): Hand {
  const actions: Action[] = seated.map((player) => ({
    street: "PRE", player, kind: vpip.includes(player) ? "call" : "fold", amount: bb,
  }));
  return {
    id, bb, sawFlop: false, showdown: [], winners: [], actions,
    players: seated.map((name, i) => ({ seat: i + 1, name, stack: 200 })),
    positions: Object.fromEntries(seated.map((n) => [n, "UTG"])),
    net: { H: heroNet },
  } as unknown as Hand;
}

const LABELS: Record<string, Label> = { F1: "Fish", F2: "Fish", W: "Balena", R: "Regular forte", K: "Roccia" };
const labelOf = (name: string): Label | null => LABELS[name] ?? null;

describe("risultato per tipo di avversario (SPEC §6.19)", () => {
  const hands = [
    hand("1", ["H", "F1", "R"], ["H", "F1"], 10), // contro Fish
    hand("2", ["H", "F1", "F2", "R"], ["H", "F1", "F2", "R"], -20), // Fish (una volta) e Regular forte
    hand("3", ["H", "X", "W"], ["H", "X"], 4), // senza etichetta; una balena seduta ma fuori
    hand("4", ["H", "F1", "F2", "W"], ["F1"], -1), // hero fuori: solo nel conteggio per fish
  ];

  it("per etichetta: una mano per etichetta presente, nell'ordine delle etichette, «senza» in fondo", () => {
    const rows = resultsByOpponentLabel(hands, "H", labelOf);
    expect(rows.map((r) => [r.label, r.hands, r.netBb])).toEqual([
      ["Regular forte", 1, -10],
      ["Fish", 2, -5],
      [null, 1, 2],
    ]);
    expect(rows[1]!.bbPer100).toBe(-250);
  });

  it("fish al tavolo: Fish e Balena seduti, esclusi l'hero; 3 vale «3 o più»", () => {
    expect(hands.map((h) => weakOpponents(h, "H", labelOf))).toEqual([1, 2, 1, 3]);
    const rows = resultsByFishCount([...hands, hand("5", ["H", "K"], [], 1)], "H", labelOf);
    expect(rows.map((r) => [r.fish, r.hands, r.netBb])).toEqual([
      [0, 1, 0.5],
      [1, 2, 7],
      [2, 1, -10],
      [3, 1, -0.5],
    ]);
  });

  it("le mani in cui l'hero non è seduto non contano", () => {
    expect(resultsByFishCount([hand("9", ["A", "F1"], ["A", "F1"], 0)], "H", labelOf)).toEqual([]);
  });
});

describe("riquadro «Contro chi vinci»", () => {
  it("due tabelle, link alla teoria dell'etichetta e «solo N mani»", () => {
    render(<OpponentTypeTables hands={[hand("1", ["H", "F1"], ["H", "F1"], 10)]} hero="H" labelOf={labelOf} />);
    const byLabel = screen.getByRole("table", { name: "Risultato per etichetta dell'avversario" });
    const row = within(byLabel).getAllByRole("row")[1]!;
    expect(within(row).getByRole("link", { name: "Fish" }).getAttribute("href")).toBe("#/teoria/ts-fish");
    expect(row.textContent).toContain("solo 1 mano");
    expect(row.textContent).toContain("+5,0 bb");
    const byFish = screen.getByRole("table", { name: "Risultato per fish al tavolo" });
    expect(within(byFish).getAllByRole("row")[1]!.textContent).toMatch(/^1.*\+500,0$/);
  });
});
