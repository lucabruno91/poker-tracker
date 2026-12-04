// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import { cbetByContext, flopPlayers, flopPosition, oopCbetNotLower, potType } from "../src/stats/potTypes";
import { describeHandFilter, filterHands, handQuery, parseHandQuery } from "../src/stats/handFilters";
import { CbetContextTable } from "../src/ui/CbetContextTable";
import { emptyCounters } from "../src/stats/aggregate";
import { handsOf } from "./helpers";

afterEach(cleanup);

const hands = ["example.txt", "sidepot.txt", "headsup.txt", "limp.txt"].flatMap(handsOf);

const byId = (suffix: string) => hands.find((h) => h.id.endsWith(suffix))!;

describe("tipo di piatto e posizione al flop (SPEC §6.20)", () => {
  it("tipo di piatto dai rilanci preflop; il walk non ne ha", () => {
    expect(hands.map((h) => [h.id.slice(-2), potType(h)])).toEqual([
      ["01", "threeBet"], ["02", "fourBet"], ["10", "threeBet"], ["11", "single"], ["12", null], ["20", "limped"],
    ]);
  });

  it("chi vede il flop e chi parla per ultimo", () => {
    // 01: HJ contro BB · 02: SB, BB all-in e BTN · 10: heads-up, BTN contro BB · 20: limp a quattro.
    expect(flopPlayers(byId("02")).map((n) => byId("02").positions[n])).toEqual(["SB", "BB", "BTN"]);
    expect(flopPlayers(byId("11"))).toEqual([]);
    expect(["01", "02", "10", "11", "20"].map((x) => flopPosition(byId(x), "HeroPlayer"))).toEqual(["ip", "oop", "oop", null, "oop"]);
    const hu = byId("10");
    const villain = flopPlayers(hu).find((n) => n !== "HeroPlayer")!;
    expect([hu.positions[villain], flopPosition(hu, villain)]).toEqual(["BTN", "ip"]);
  });

  it("c-bet per contesto: righe fisse, 4-bet solo con flop, contatori sommati", () => {
    const rows = cbetByContext(hands, "HeroPlayer");
    expect(rows.map((r) => [r.pot, r.position, r.counters.flops])).toEqual([
      ["single", "ip", 0], ["single", "oop", 0], ["threeBet", "ip", 1], ["threeBet", "oop", 1], ["fourBet", "ip", 0], ["fourBet", "oop", 1],
    ]);
    expect(cbetByContext(hands.filter((h) => !h.id.endsWith("02")), "HeroPlayer")).toHaveLength(4);
  });

  it("c-bet fuori posizione non più bassa, con abbastanza casi", () => {
    const row = (position: "ip" | "oop", cbet: number, cbetOpp: number) => ({
      pot: "single" as const, position, counters: { ...emptyCounters(), cbet, cbetOpp },
    });
    expect(oopCbetNotLower([row("ip", 12, 20), row("oop", 12, 20)], 20)).toEqual(["single"]);
    expect(oopCbetNotLower([row("ip", 12, 20), row("oop", 8, 20)], 20)).toEqual([]);
    expect(oopCbetNotLower([row("ip", 12, 20), row("oop", 19, 19)], 20)).toEqual([]);
  });
});

describe("filtri «Piatto» e «Al flop» nella lista Mani", () => {
  const ids = (q: string) => filterHands(hands, "HeroPlayer", parseHandQuery(q)).map((h) => h.id.slice(-2)).sort();

  it("filtrano e restano nell'URL", () => {
    expect(ids("piatto=3bet")).toEqual(["01", "10"]);
    expect(ids("piatto=4bet")).toEqual(["02"]);
    expect(ids("piatto=limp")).toEqual(["20"]);
    expect(ids("piatto=un-rilancio")).toEqual(["11"]);
    expect(ids("flop=ip")).toEqual(["01"]);
    expect(ids("flop=oop")).toEqual(["02", "10", "20"]);
    expect(ids("piatto=3bet&flop=oop")).toEqual(["10"]);
    const f = parseHandQuery("piatto=un-rilancio&flop=oop");
    expect(f).toEqual({ sort: "recent", pot: "single", flopPos: "oop" });
    expect(handQuery(f)).toBe("piatto=un-rilancio&flop=oop");
    expect(describeHandFilter(f)).toBe("piatto con un rilancio, fuori posizione al flop");
    expect(parseHandQuery("piatto=x&flop=y")).toEqual({ sort: "recent" });
  });
});

describe("riquadro «C-bet per tipo di piatto»", () => {
  it("una riga per contesto, i flop visti aprono le mani", () => {
    render(<CbetContextTable hands={hands} hero="HeroPlayer" />);
    const table = screen.getByRole("table", { name: "C-bet per tipo di piatto e posizione" });
    const rows = within(table).getAllByRole("row").slice(1);
    expect(rows.map((r) => within(r).getAllByRole("cell").slice(0, 3).map((c) => c.textContent))).toEqual([
      ["Un rilancio", "In posizione", "0"],
      ["Un rilancio", "Fuori posizione", "0"],
      ["3-bet", "In posizione", "1"],
      ["3-bet", "Fuori posizione", "1"],
      ["4-bet o più", "In posizione", "0"],
      ["4-bet o più", "Fuori posizione", "1"],
    ]);
    expect(within(rows[3]!).getByRole("link", { name: "1 flop visti, 3-bet, fuori posizione" }).getAttribute("href")).toBe(
      "#/mani?piatto=3bet&flop=oop",
    );
  });

  it("senza link alla lista Mani quando la selezione del grafico è applicata", () => {
    render(<CbetContextTable hands={hands} hero="HeroPlayer" links={false} />);
    const table = screen.getByRole("table", { name: "C-bet per tipo di piatto e posizione" });
    expect(within(table).queryAllByRole("link").filter((a) => a.getAttribute("href")?.startsWith("#/mani"))).toEqual([]);
    expect(within(within(table).getAllByRole("row")[4]!).getAllByRole("cell")[2]?.textContent).toBe("1");
  });

  it("senza flop in piatti rilanciati", () => {
    render(<CbetContextTable hands={hands.filter((h) => h.id.endsWith("11"))} hero="HeroPlayer" />);
    expect(screen.getByText("Nessun flop visto in un piatto rilanciato.")).toBeTruthy();
  });
});
