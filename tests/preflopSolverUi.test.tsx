// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import { PreflopDecisionLines, PreflopSolverTable } from "../src/ui/PreflopSolver";
import { HERO, mk, table } from "./preflopHands";

afterEach(cleanup);

const openHJ = (cards: string) => mk(table("HJ"), [["U", "fold"], [HERO, "raise"]], cards);

describe("riquadro «Preflop contro il solver»", () => {
  it("conteggi per spot e posizione, con i link alla lista Mani", () => {
    render(<PreflopSolverTable hands={[openHJ("Kh 4h"), openHJ("5c 5d"), openHJ("9s 8s")]} hero={HERO} />);
    const row = screen.getByRole("row", { name: /Apertura HJ/ });
    const cells = within(row).getAllByRole("cell").map((c) => c.textContent);
    expect(cells).toEqual(["Apertura", "HJ", "3", "1", "1", "1 (33%)", "Voci: Aprire per primo (unopened): range e dimensione"]);
    const dev = within(row).getByRole("link", { name: /^Deviazioni: 1/ });
    expect(dev.getAttribute("href")).toBe("#/mani?pos=HJ&preflop=deviazioni&spot=apertura");
    expect(within(row).getByRole("link", { name: /^Decisioni: 3/ }).getAttribute("href")).toBe("#/mani?pos=HJ&preflop=solver&spot=apertura");
  });

  it("senza link alla lista Mani quando la selezione del grafico è applicata", () => {
    render(<PreflopSolverTable hands={[openHJ("Kh 4h"), openHJ("5c 5d"), openHJ("9s 8s")]} hero={HERO} links={false} />);
    const row = screen.getByRole("row", { name: /Apertura HJ/ });
    expect(within(row).getAllByRole("cell").map((c) => c.textContent).slice(0, 6)).toEqual(["Apertura", "HJ", "3", "1", "1", "1 (33%)"]);
    expect(within(row).queryAllByRole("link").filter((a) => a.getAttribute("href")?.startsWith("#/mani"))).toEqual([]);
  });

  it("senza spot da solver", () => {
    render(<PreflopSolverTable hands={[]} hero={HERO} />);
    expect(screen.getByText(/Nessuna decisione/)).toBeTruthy();
  });
});

describe("riga della schermata Mano", () => {
  it("tabella, azione, esito e link alla griglia", () => {
    const h = mk(table("HJ"), [["U", "fold"], [HERO, "fold"]], "5c 5d");
    const { container } = render(<PreflopDecisionLines hand={h} hero={HERO} />);
    expect(container.textContent).toContain("Tabella (HJ, apertura): rilancia 48% · tu: fold → mista");
    expect(screen.getByRole("link", { name: "Vedi la griglia" }).getAttribute("href")).toBe("#/preflop?modo=apertura&scenario=HJ&mano=55");
  });

  it("niente riga fuori dagli spot da solver", () => {
    const h = mk(table("BB"), [["U", "raise"], ["H", "call"], [HERO, "fold"]], "7h 2d");
    const { container } = render(<PreflopDecisionLines hand={h} hero={HERO} />);
    expect(container.textContent).toBe("");
  });
});

describe("tabella «Per settimana»", () => {
  const at = (cards: string, playedAt: string) => mk(table("HJ"), [["U", "fold"], [HERO, "raise"]], cards, playedAt);

  it("compare con almeno due settimane, con deviazioni e miste", () => {
    render(<PreflopSolverTable hands={[at("9s 8s", "2026-11-24T20:00:00"), at("5c 5d", "2026-12-01T20:00:00"), at("Kh 4h", "2026-12-02T20:00:00")]} hero={HERO} />);
    const t = screen.getByRole("table", { name: "Decisioni preflop per settimana" });
    const rows = within(t).getAllByRole("row").slice(1).map((r) => within(r).getAllByRole("cell").map((c) => c.textContent));
    expect(rows).toEqual([
      ["2026-W48", "23/11/2026 – 29/11/2026", "1", "1 (100%)", "0 (0%)"],
      ["2026-W49", "30/11/2026 – 06/12/2026", "2", "0 (0%)", "1 (50%)"],
    ]);
  });

  it("non compare con una settimana sola", () => {
    render(<PreflopSolverTable hands={[at("9s 8s", "2026-11-24T20:00:00"), at("Kh 4h", "2026-11-25T20:00:00")]} hero={HERO} />);
    expect(screen.queryByRole("table", { name: "Decisioni preflop per settimana" })).toBeNull();
  });
});

describe("riquadro «Preflop contro il solver» — posizione", () => {
  it("la posizione è testo semplice, senza tooltip", () => {
    render(<PreflopSolverTable hands={[openHJ("Kh 4h")]} hero={HERO} />);
    const row = screen.getByRole("row", { name: /Apertura HJ/ });
    const cell = within(row).getAllByRole("cell")[1]!;
    expect(cell.textContent).toBe("HJ");
    expect(cell.children).toHaveLength(0);
  });
});
