// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { PreflopView } from "../src/preflop/PreflopView";
import { parsePreflopQuery, preflopQuery, type PreflopState } from "../src/preflop/url";
import { href, parseRoute } from "../src/ui/router";

afterEach(cleanup);

const click = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));
const clickIn = (group: string, name: string) =>
  fireEvent.click(within(screen.getByRole("group", { name: group })).getByRole("button", { name }));

describe("PreflopView", () => {
  it("parte dall'apertura del BTN, con griglia 13×13 e legenda", () => {
    render(<PreflopView />);
    expect(screen.getByRole("heading", { name: "Apertura da BTN" })).toBeTruthy();
    expect(screen.getAllByRole("button", { name: /^[AKQJT2-9]{2}[so]?: / })).toHaveLength(169);
    expect(screen.getByText(/Apri in tutto circa il 40,5% delle mani/)).toBeTruthy();
  });

  it("aria-label delle celle con le frequenze miste", () => {
    render(<PreflopView />);
    clickIn("Scenario", "HJ");
    expect(screen.getByRole("button", { name: "55: rilancia 48%" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "K4s: rilancia" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "98s: fold" })).toBeTruthy();
  });

  it("contro un rilancio: posizione dell'hero e di chi ha rilanciato", () => {
    render(<PreflopView />);
    click("Contro un rilancio");
    expect(screen.getByRole("heading", { name: "BB contro il rilancio di BTN" })).toBeTruthy();
    clickIn("Ha rilanciato", "SB");
    expect(screen.getByRole("heading", { name: "BB contro il rilancio di SB" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "A2s: 3-bet 49% · call 51%" })).toBeTruthy();
    // il SB non affronta mai il rilancio del SB: si passa all'ultimo rilancio possibile (BTN)
    clickIn("Tu sei in", "SB");
    expect(screen.getByRole("heading", { name: "SB contro il rilancio di BTN" })).toBeTruthy();
    // chi ha rilanciato resta lo stesso, se possibile
    clickIn("Ha rilanciato", "HJ");
    clickIn("Tu sei in", "CO");
    expect(screen.getByRole("heading", { name: "CO contro il rilancio di HJ" })).toBeTruthy();
  });

  it("toccando una mano mostra l'azione in tutti gli scenari della modalità", () => {
    render(<PreflopView />);
    click("55: rilancia");
    const list = screen.getByRole("region", { name: "Azioni con 55" });
    const terms = within(list).getAllByRole("term").map((t) => t.textContent);
    expect(terms).toEqual(["UTG", "HJ", "CO", "BTN", "SB", "BB contro limp del SB"]);
    const defs = within(list).getAllByRole("definition").map((d) => d.textContent);
    expect(defs).toEqual(["Rilancia 19%", "Rilancia 48%", "Rilancia", "Rilancia", "Rilancia 50% · Limp 50%", "Rilancia"]);
    // cambiando modalità l'ispezione si chiude
    click("Squeeze");
    expect(screen.queryByRole("region", { name: /Azioni con/ })).toBeNull();
  });
});

describe("indirizzo della schermata Preflop", () => {
  it("#/preflop apre la schermata", () => {
    expect(href.preflop()).toBe("#/preflop");
    expect(parseRoute(href.preflop())).toEqual({ name: "preflop", query: "" });
  });
});

describe("stato della vista nell'indirizzo", () => {
  it("lettura e scrittura della query", () => {
    expect(parsePreflopQuery("")).toEqual({ mode: "apertura", scenario: "BTN", hand: null });
    expect(parsePreflopQuery("modo=facing&scenario=BB_SB&mano=A2s")).toEqual({ mode: "facing", scenario: "BB_SB", hand: "A2s" });
    // valori sconosciuti → predefiniti della modalità
    expect(parsePreflopQuery("modo=facing&scenario=HJ&mano=ZZ")).toEqual({ mode: "facing", scenario: "BB_BTN", hand: null });
    expect(parsePreflopQuery("modo=boh")).toEqual({ mode: "apertura", scenario: "BTN", hand: null });
    expect(preflopQuery({ mode: "apertura", scenario: "BTN", hand: null })).toBe("");
    expect(preflopQuery({ mode: "apertura", scenario: "HJ", hand: "55" })).toBe("modo=apertura&scenario=HJ&mano=55");
    expect(preflopQuery({ mode: "apertura", scenario: "BTN", hand: "55" })).toBe("mano=55");
    const q = "modo=react3&scenario=SB_BB&mano=99";
    expect(preflopQuery(parsePreflopQuery(q))).toBe(q);
    expect(parseRoute(href.preflop(q))).toEqual({ name: "preflop", query: q });
  });

  it("la vista apre scenario e ispezione indicati", () => {
    render(<PreflopView value={{ mode: "facing", scenario: "HJ_UTG", hand: "AQs" }} />);
    expect(screen.getByRole("heading", { name: "HJ contro il rilancio di UTG" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "AQs: 3-bet 61% · call 39%" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("region", { name: "Azioni con AQs" })).toBeTruthy();
  });

  it("ogni scelta comunica il nuovo stato", () => {
    const states: PreflopState[] = [];
    render(<PreflopView value={{ mode: "apertura", scenario: "BTN", hand: null }} onChange={(s) => states.push(s)} />);
    clickIn("Scenario", "HJ");
    click("55: rilancia 48%");
    click("Contro un rilancio");
    expect(states).toEqual([
      { mode: "apertura", scenario: "HJ", hand: null },
      { mode: "apertura", scenario: "HJ", hand: "55" },
      { mode: "facing", scenario: "BB_BTN", hand: null },
    ]);
  });

  it("segue l'indirizzo cambiato da fuori", () => {
    const { rerender } = render(<PreflopView value={{ mode: "apertura", scenario: "BTN", hand: null }} />);
    rerender(<PreflopView value={{ mode: "react3", scenario: "SB_BB", hand: "TT" }} />);
    expect(screen.getByRole("heading", { name: "Hai aperto: SB contro il BB" })).toBeTruthy();
    expect(screen.getByRole("region", { name: "Azioni con TT" })).toBeTruthy();
  });
});
