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
