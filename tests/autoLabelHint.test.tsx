// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { effectiveLabel } from "../src/labels/autoLabel";
import { emptyCounters } from "../src/stats/aggregate";
import { AutoLabelHint } from "../src/ui/components";

afterEach(cleanup);

const fish = { ...emptyCounters(), hands: 100, vpip: 40, pfr: 20 };

describe("<AutoLabelHint>", () => {
  it("etichetta tua diversa: «auto: Fish» con il motivo nel tooltip", () => {
    render(<AutoLabelHint info={effectiveLabel({ name: "x", label: "Roccia" }, fish)} />);
    const term = screen.getByText("auto: Fish");
    const tip = screen.getByRole("tooltip", { hidden: true });
    expect(term.getAttribute("aria-describedby")).toBe(tip.id);
    expect(tip.textContent).toBe(
      "Le statistiche dicono Fish: VPIP 40%, PFR 20% su 100 mani: VPIP almeno 35% e almeno 10 punti sopra il PFR. L'etichetta mostrata è la tua.",
    );
  });

  it("etichetta di Claude diversa", () => {
    render(<AutoLabelHint info={effectiveLabel({ name: "x", claudeLabel: "Regular medio" }, fish)} />);
    expect(screen.getByRole("tooltip", { hidden: true }).textContent).toMatch(/è quella di Claude\.$/);
  });

  it("nessun segnale quando coincidono o l'etichetta è già l'automatica", () => {
    const { container } = render(
      <>
        <AutoLabelHint info={effectiveLabel({ name: "x", label: "Fish" }, fish)} />
        <AutoLabelHint info={effectiveLabel(undefined, fish)} />
      </>,
    );
    expect(container.textContent).toBe("");
  });
});
