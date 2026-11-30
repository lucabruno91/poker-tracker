import { describe, expect, it } from "vitest";
import { emptyHeadToHead, headToHead, headToHeadAll } from "../src/stats/headToHead";
import { handsOf } from "./helpers";

const all = ["example.txt", "sidepot.txt", "headsup.txt", "limp.txt"].flatMap(handsOf);
const HERO = "HeroPlayer";

describe("headToHead", () => {
  it("heads-up: conta solo le mani in cui entrambi sono VPIP", () => {
    // 3 mani contro VillainHU: nelle ultime due l'avversario folda il blind.
    expect(headToHead(all, HERO, "VillainHU")).toEqual({
      hands: 1, netBb: -100, showdowns: 1, showdownBb: -100, multiway: 0,
    });
  });

  it("multiway con showdown: tutto il netto dell'hero, segnato come multiway", () => {
    const expected = { hands: 1, netBb: 69, showdowns: 1, showdownBb: 69, multiway: 1 };
    expect(headToHead(all, HERO, "ShortOne")).toEqual(expected);
    expect(headToHead(all, HERO, "Ab9//123")).toEqual(expected);
  });

  it("chi rilancia e poi folda preflop è VPIP: la mano conta", () => {
    expect(headToHead(all, HERO, "BetaTwo")).toEqual({ hands: 1, netBb: 9, showdowns: 0, showdownBb: 0, multiway: 1 });
    expect(headToHead(all, HERO, "AlphaOne")).toEqual({ hands: 1, netBb: 9, showdowns: 0, showdownBb: 0, multiway: 1 });
  });

  it("showdown solo se ci arrivano entrambi", () => {
    // limp.txt: l'hero folda al flop, ButtonFour vince allo showdown.
    expect(headToHead(all, HERO, "ButtonFour")).toEqual({ hands: 1, netBb: -1, showdowns: 0, showdownBb: 0, multiway: 1 });
  });

  it("senza VPIP dell'avversario (check o fold dal blind) nessuna mano", () => {
    expect(headToHead(all, HERO, "BigTwo")).toEqual(emptyHeadToHead());
    expect(headToHead(all, HERO, "GammaFour")).toEqual(emptyHeadToHead());
    expect(headToHead(all, HERO, "SitterX")).toEqual(emptyHeadToHead());
  });

  it("giocatore assente o hero contro sé stesso: vuoto", () => {
    expect(headToHead(all, HERO, "Nessuno")).toEqual(emptyHeadToHead());
    expect(headToHead(all, HERO, HERO)).toEqual(emptyHeadToHead());
  });

  it("vale anche dal punto di vista di un altro giocatore", () => {
    expect(headToHead(all, "VillainHU", HERO)).toEqual({
      hands: 1, netBb: 95, showdowns: 1, showdownBb: 95, multiway: 0,
    });
  });
});

describe("headToHeadAll", () => {
  const map = headToHeadAll(all, HERO);

  it("solo avversari con almeno una mano contro l'hero, mai l'hero", () => {
    expect([...map.keys()].sort()).toEqual(["Ab9//123", "AlphaOne", "BetaTwo", "ButtonFour", "LimperOne", "ShortOne", "VillainHU"]);
  });

  it("coincide con headToHead per ogni avversario", () => {
    for (const [name, r] of map) expect(r, name).toEqual(headToHead(all, HERO, name));
  });
});
