// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import { describeHandFilter, filterHands, handQuery, parseHandQuery } from "../src/stats/handFilters";
import { preflopSituation, resultsBySituation } from "../src/stats/situations";
import { SituationTable } from "../src/ui/SituationTable";
import type { ActionKind, Hand } from "../src/types";
import { HERO, mk, table } from "./preflopHands";

afterEach(cleanup);

/** Mano con il risultato dell'hero in centesimi (bb = 2). */
function withNet(h: Hand, net: number): Hand {
  return { ...h, net: { ...h.net, [HERO]: net } };
}

const unopened = (net = 0) => withNet(mk(table("CO"), [["U", "fold"], ["H", "fold"], [HERO, "raise"], ["B", "fold"], ["S", "fold"], ["G", "fold"]]), net);
const vsRaise = (net = 0) => withNet(mk(table("BB"), [["U", "raise"], ["H", "fold"], ["C", "fold"], ["B", "fold"], ["S", "fold"], [HERO, "call"]]), net);
const pre = (pos: Parameters<typeof table>[0], actions: [string, ActionKind][]) => mk(table(pos), actions);

describe("situazione preflop (SPEC §6.16)", () => {
  it("le quattro situazioni e il walk", () => {
    expect(preflopSituation(unopened(), HERO)).toBe("unopened");
    expect(preflopSituation(pre("BTN", [["U", "call"], ["H", "call"], ["C", "fold"], [HERO, "raise"]]), HERO)).toBe("limped");
    expect(preflopSituation(vsRaise(), HERO)).toBe("raised");
    expect(preflopSituation(pre("SB", [["U", "raise"], ["H", "raise"], ["C", "fold"], ["B", "fold"], [HERO, "fold"]]), HERO)).toBe("threeBet");
    // Walk: tutti foldano, il BB non agisce.
    expect(preflopSituation(pre("BB", [["U", "fold"], ["H", "fold"], ["C", "fold"], ["B", "fold"], ["S", "fold"]]), HERO)).toBeNull();
  });

  it("conta la prima azione: chi apre e riceve una 3-bet resta nel piatto non aperto", () => {
    const h = pre("BTN", [["U", "fold"], ["H", "fold"], ["C", "fold"], [HERO, "raise"], ["S", "raise"], ["G", "fold"], [HERO, "fold"]]);
    expect(preflopSituation(h, HERO)).toBe("unopened");
  });

  it("righe per situazione e posizione, dal risultato peggiore", () => {
    const rows = resultsBySituation([unopened(10), unopened(-30), vsRaise(-100), vsRaise(40)], HERO);
    expect(rows.map((r) => [r.situation, r.position, r.hands, r.netBb, r.bbPer100])).toEqual([
      ["raised", "BB", 2, -30, -1500],
      ["unopened", "CO", 2, -10, -500],
    ]);
  });
});

describe("filtro «situazione» della lista Mani", () => {
  it("filtra, va e torna dall'URL e si descrive", () => {
    const hands = [unopened(), vsRaise()];
    const f = parseHandQuery("pos=BB&situazione=rilancio");
    expect(f).toEqual({ sort: "recent", position: "BB", situation: "raised" });
    expect(filterHands(hands, HERO, f)).toEqual([hands[1]]);
    expect(handQuery(f)).toBe("pos=BB&situazione=rilancio");
    expect(describeHandFilter(f)).toBe("BB, contro un rilancio");
    expect(parseHandQuery("situazione=boh").situation).toBeUndefined();
  });
});

describe("riquadro «Dove vinci e dove perdi»", () => {
  it("righe con link alla lista Mani e nota sui pochi casi", () => {
    render(<SituationTable hands={[unopened(10), vsRaise(-100)]} hero={HERO} />);
    const rows = within(screen.getByRole("table", { name: "Risultato per situazione preflop" })).getAllByRole("row").slice(1);
    expect(within(rows[0]!).getAllByRole("cell").map((c) => c.textContent)).toEqual([
      "Contro un rilancio", "BB", "1solo 1 mano", "−50,0 bb", "−5000,0",
    ]);
    const link = within(rows[0]!).getByRole("link", { name: /^1 mano, contro un rilancio da BB/ });
    expect(link.getAttribute("href")).toBe("#/mani?pos=BB&situazione=rilancio");
  });

  it("senza link alla lista Mani quando la selezione del grafico è applicata", () => {
    render(<SituationTable hands={[unopened(10), vsRaise(-100)]} hero={HERO} links={false} />);
    const table = screen.getByRole("table", { name: "Risultato per situazione preflop" });
    expect(within(table).queryAllByRole("link")).toEqual([]);
    expect(within(within(table).getAllByRole("row")[1]!).getAllByRole("cell")[2]?.textContent).toBe("1solo 1 mano");
  });

  it("senza mani", () => {
    render(<SituationTable hands={[]} hero={HERO} />);
    expect(screen.getByText(/Nessuna mano/)).toBeTruthy();
  });
});
