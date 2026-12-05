// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { PositionTable } from "../src/ui/PositionTable";
import { SituationTable } from "../src/ui/SituationTable";
import { HandReplayer } from "../src/ui/HandReplayer";
import { handsOf } from "./helpers";

afterEach(cleanup);

const hands = ["example.txt", "sidepot.txt", "headsup.txt", "limp.txt"].flatMap(handsOf);
const POSITIONS = new Set(["UTG", "HJ", "CO", "BTN", "SB", "BB", "EP"]);

/** Nessun termine con tooltip (`.term`) contiene una posizione. */
function positionTerms(root: HTMLElement): string[] {
  return [...root.querySelectorAll(".term")].map((e) => e.textContent ?? "").filter((t) => POSITIONS.has(t));
}

describe("posizioni senza tooltip (SPEC §8)", () => {
  it("tabella «Per posizione»", () => {
    const { container } = render(<PositionTable hands={hands} player="HeroPlayer" />);
    expect(container.querySelector("tbody td")?.textContent).toMatch(/^(UTG|HJ|CO|BTN|SB|BB|EP)$/);
    expect(positionTerms(container)).toEqual([]);
  });

  it("riquadro «Dove vinci e dove perdi»", () => {
    const { container } = render(<SituationTable hands={hands} hero="HeroPlayer" />);
    expect(positionTerms(container)).toEqual([]);
  });

  it("replayer della mano", () => {
    const { container } = render(<HandReplayer hand={hands[0]!} />);
    expect(container.textContent).toMatch(/BTN|SB|BB/);
    expect(positionTerms(container)).toEqual([]);
  });
});
