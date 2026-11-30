// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { HandList } from "../src/ui/HandList";
import { handsOf } from "./helpers";

afterEach(cleanup);

describe("<HandList>", () => {
  it("la posizione è testo semplice, senza tooltip", () => {
    const hands = handsOf("example.txt");
    const { container } = render(<HandList hands={hands} hero="HeroPlayer" />);
    expect(screen.queryAllByRole("tooltip", { hidden: true })).toHaveLength(0);
    expect(container.querySelector(".term")).toBeNull();
    const pos = hands[0]!.positions.HeroPlayer!;
    expect(screen.getAllByRole("cell").some((c) => c.textContent === pos)).toBe(true);
  });
});
