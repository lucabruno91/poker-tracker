// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import { emptyCounters } from "../src/stats/aggregate";
import { StatsGrid } from "../src/ui/components";
import { PreflopDecisionLines, PreflopSolverTable } from "../src/ui/PreflopSolver";
import { HERO, mk, table } from "./preflopHands";

afterEach(cleanup);

/** VPIP 40% (fuori, sopra 27%), PFR 20% (nell'intervallo), su 100 mani. */
const counters = { ...emptyCounters(), hands: 100, vpip: 40, pfr: 20 };

describe("link alla teoria", () => {
  it("una statistica fuori riferimento rimanda alle sue voci", () => {
    render(<StatsGrid counters={counters} compare />);
    const link = screen.getByRole("link", { name: "Aprire per primo (unopened): range e dimensione" });
    expect(link.getAttribute("href")).toBe("#/teoria/p-open");
    expect(screen.getByRole("link", { name: "Statistiche generali: VPIP, PFR, 3-bet, squeeze" }).getAttribute("href")).toBe("#/teoria/hud-gen");
    // solo il VPIP è fuori: le voci compaiono una volta
    expect(screen.getAllByText(/Approfondisci/)).toHaveLength(1);
  });

  it("senza confronto, nessun link", () => {
    render(<StatsGrid counters={counters} />);
    expect(screen.queryByText(/Approfondisci/)).toBeNull();
  });

  it("riga della mano: voce dello spot", () => {
    const h = mk(table("BB"), [["U", "raise"], ["H", "fold"], ["C", "fold"], ["B", "fold"], ["S", "fold"], [HERO, "call"]], "7h 2d");
    render(<PreflopDecisionLines hand={h} hero={HERO} />);
    expect(screen.getByRole("link", { name: "Difesa del grande buio contro un RFI" }).getAttribute("href")).toBe("#/teoria/p-bb-rfi");
    expect(screen.getByRole("link", { name: /^3-bet polarizzata del BB/ }).getAttribute("href")).toBe("#/teoria/p-bb-pol");
  });

  it("riquadro del Riepilogo: colonna Teoria", () => {
    render(<PreflopSolverTable hands={[mk(table("SB"), [["U", "fold"], ["H", "fold"], ["C", "fold"], ["B", "fold"], [HERO, "raise"]], "Ah Kd")]} hero={HERO} />);
    const row = screen.getByRole("row", { name: /Apertura SB/ });
    expect(within(row).getByRole("link", { name: "Apertura dal piccolo buio: rilancio e limp" }).getAttribute("href")).toBe("#/teoria/p-sbopen");
  });
});
