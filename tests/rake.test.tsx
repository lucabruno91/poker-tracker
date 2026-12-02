// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { heroRake, rakeShares } from "../src/stats/rake";
import { RakeBox } from "../src/ui/RakeBox";
import type { Hand } from "../src/types";
import { handsOf, oneHand } from "./helpers";

afterEach(cleanup);

/** Mano minima con chi ha incassato quanto: `collected = net + invested`. */
function fake(rake: number, collected: Record<string, number>, bb = 2, extra: string[] = []): Hand {
  const names = [...Object.keys(collected), ...extra];
  return {
    id: "x", bb, rake,
    players: names.map((name, i) => ({ seat: i + 1, name, stack: 200 })),
    winners: Object.keys(collected).filter((n) => (collected[n] ?? 0) > 0),
    invested: Object.fromEntries(names.map((n) => [n, 10])),
    net: Object.fromEntries(names.map((n) => [n, (collected[n] ?? 0) - 10])),
  } as unknown as Hand;
}

describe("rake pagato (SPEC §6.18)", () => {
  it("un solo vincitore paga tutto il rake", () => {
    const h = oneHand("sidepot.txt"); // l'hero incassa main e side pot, rake €0,12
    expect(rakeShares(h)).toEqual({ HeroPlayer: 12 });
  });

  it("piatto diviso: in proporzione all'incasso, in centesimi interi che sommano al rake", () => {
    expect(rakeShares(fake(3, { A: 100, B: 100 }))).toEqual({ A: 2, B: 1 }); // a parità, il primo
    expect(rakeShares(fake(3, { A: 100, B: 200 }))).toEqual({ A: 1, B: 2 });
    expect(rakeShares(fake(5, { A: 10, B: 30, C: 60 }))).toEqual({ A: 1, B: 1, C: 3 }); // 0,5 · 1,5 · 3
    const shares = rakeShares(fake(7, { A: 33, B: 33, C: 34 }));
    expect(Object.values(shares).reduce((a, b) => a + b, 0)).toBe(7);
  });

  it("niente rake o nessun incasso: nessuna quota", () => {
    expect(rakeShares(fake(0, { A: 50 }))).toEqual({});
    expect(rakeShares(fake(2, {}, 2, ["A"]))).toEqual({});
  });

  it("su tutte le fixture sintetiche la somma delle quote è il rake", () => {
    for (const f of ["example.txt", "headsup.txt", "limp.txt", "sidepot.txt"]) {
      for (const h of handsOf(f)) {
        const sum = Object.values(rakeShares(h)).reduce((a, b) => a + b, 0);
        expect(sum, `${f} ${h.id}`).toBe(h.winners.length > 0 ? h.rake : 0);
      }
    }
  });

  it("totale dell'hero in centesimi e in bb mano per mano, solo le mani in cui è seduto", () => {
    const sum = heroRake(
      [fake(2, { H: 50 }), fake(10, { H: 40 }, 10), fake(3, { V: 9 }, 2, ["H"]), fake(5, { V: 9 })],
      "H",
    );
    expect(sum).toEqual({ hands: 3, rake: 12, rakeBb: 2, rakedPots: 2 });
  });
});

describe("riquadro «Rake»", () => {
  it("rake pagato, risultato senza rake e quota delle vincite", () => {
    const { container } = render(<RakeBox rake={{ hands: 200, rake: 60, rakeBb: 30, rakedPots: 25 }} net={40} netBb={20} />);
    const text = container.textContent ?? "";
    expect(text).toContain("Rake pagato: €0,60 · 30,0 bb · 15,0 bb/100 in 25 piatti vinti");
    expect(text).toContain("Senza rake: +€1,00 · +50,0 bb · +25,0 bb/100");
    expect(text).toContain("Il rake si porta via il 60% di quello che avresti vinto.");
    expect(screen.getByRole("link", { name: "Rake" }).getAttribute("href")).toBe("#/teoria/f-rake");
  });

  it("in perdita anche senza rake: niente quota; in attivo solo senza rake: lo dice", () => {
    const { container, rerender } = render(
      <RakeBox rake={{ hands: 100, rake: 10, rakeBb: 5, rakedPots: 4 }} net={-40} netBb={-20} />,
    );
    expect(container.textContent).not.toContain("si porta via");
    rerender(<RakeBox rake={{ hands: 100, rake: 60, rakeBb: 30, rakedPots: 4 }} net={-20} netBb={-10} />);
    expect(container.textContent).toContain("Senza il rake saresti in attivo: il rake si porta via più di quello che vinci.");
  });

  it("nessuna mano", () => {
    render(<RakeBox rake={{ hands: 0, rake: 0, rakeBb: 0, rakedPots: 0 }} net={0} netBb={0} />);
    expect(screen.getByText("Nessuna mano.")).toBeTruthy();
  });
});
