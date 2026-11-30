import { describe, expect, it } from "vitest";
import { spotEquity } from "../src/stats/allInEv";
import { buildReplay, callEv, potOdds, spotKey, stackToPot, type ReplayStep } from "../src/stats/replay";
import { checkReplay, handsOf, oneHand } from "./helpers";

const byText = (steps: ReplayStep[], text: string) => {
  const s = steps.find((x) => x.text === text);
  if (!s) throw new Error(`passo mancante: ${text}`);
  return s;
};

describe("pot odds, SPR, EV", () => {
  it("pot odds: da chiamare sul piatto finale", () => {
    expect(potOdds(12, 36)).toBe(0.25);
    expect(potOdds(0, 36)).toBeNull();
  });

  it("SPR: stack effettivo sul piatto", () => {
    expect(stackToPot(182, [182], 36)).toBeCloseTo(182 / 36);
    // Effettivo = il minore tra hero e il maggiore degli avversari.
    expect(stackToPot(150, [0, 50], 150)).toBeCloseTo(1 / 3);
    expect(stackToPot(40, [300], 20)).toBe(2);
    expect(stackToPot(100, [100], 0)).toBeNull();
  });

  it("+EV se l'equity copre le pot odds", () => {
    expect(callEv(0.38, 0.25)).toBe("+EV");
    expect(callEv(0.25, 0.25)).toBe("+EV");
    expect(callEv(0.2, 0.25)).toBe("−EV");
    expect(callEv(0.5, null)).toBeNull();
  });
});

describe("buildReplay — decisioni dell'hero", () => {
  it("solo ai passi in cui l'hero agisce, blind esclusi", () => {
    const steps = buildReplay(oneHand("example.txt"));
    expect(steps.filter((s) => s.decision).map((s) => s.text)).toEqual([
      "HeroPlayer rilancia a €0,14",
      "HeroPlayer punta €0,16",
    ]);
  });

  it("multiway preflop: da chiamare e pot odds, niente equity; SPR al flop", () => {
    const steps = buildReplay(oneHand("example.txt"));
    // Prima del rilancio: blind 1 + 2 e apertura a 5 davanti; da chiamare 5.
    expect(byText(steps, "HeroPlayer rilancia a €0,14").decision).toEqual({ toCall: 5, potOdds: 5 / 13 });
    // Flop: piatto 34, hero 185 dietro, AlphaOne 71 → effettivo 71. Le carte di AlphaOne non sono note.
    const bet = byText(steps, "HeroPlayer punta €0,16").decision;
    expect(bet?.toCall).toBe(0);
    expect(bet?.potOdds).toBeNull();
    expect(bet?.spr).toBeCloseTo(71 / 34);
    expect(bet?.equitySpot).toBeUndefined();
  });

  it("heads-up con carte mostrate: equity spot preflop e al flop", () => {
    const [hu] = handsOf("headsup.txt");
    if (!hu) throw new Error("fixture");
    const steps = buildReplay(hu);
    const raise = byText(steps, "HeroPlayer rilancia a €0,18").decision;
    expect(raise).toMatchObject({ toCall: 4, potOdds: 4 / 12 });
    expect(raise?.spr).toBeUndefined();
    expect(raise?.equitySpot).toEqual({ heroCards: "Qs Qh", opponentCards: "As Kd", board: [] });

    const shove = byText(steps, "HeroPlayer punta €1,82 ed è all-in").decision;
    expect(shove?.toCall).toBe(0);
    expect(shove?.spr).toBeCloseTo(182 / 36);
    expect(shove?.equitySpot).toEqual({ heroCards: "Qs Qh", opponentCards: "As Kd", board: ["Ac", "7d", "2s"] });
    if (!shove?.equitySpot) throw new Error("spot");
    expect(spotKey(shove.equitySpot)).toBe("Qs Qh|As Kd|Ac 7d 2s");
    // QQ contro AK su Ac 7d 2s: servono una Q o una scala runner-runner.
    const eq = spotEquity(shove.equitySpot);
    expect(eq).toBeGreaterThan(0.05);
    expect(eq).toBeLessThan(0.15);
  });

  it("due avversari: niente equity; da chiamare limitato allo stack", () => {
    const steps = buildReplay(oneHand("sidepot.txt"));
    const call = byText(steps, "HeroPlayer chiama €0,30").decision;
    // Puntate 20 + 50 + 50 al centro, da chiamare 30.
    expect(call).toEqual({ toCall: 30, potOdds: 30 / 150 });
    // Flop: piatto 150, hero 150, avversari 0 (all-in) e 50 → effettivo 50.
    expect(byText(steps, "HeroPlayer punta €0,50").decision?.spr).toBeCloseTo(50 / 150);
  });

  it("limp e fold al flop", () => {
    const steps = buildReplay(oneHand("limp.txt"));
    expect(byText(steps, "HeroPlayer chiama €0,02").decision).toEqual({ toCall: 2, potOdds: 2 / 5 });
    expect(byText(steps, "HeroPlayer fa fold").decision).toEqual({ toCall: 4, potOdds: 4 / 16, spr: 198 / 8 });
  });
});

describe("buildReplay — mano d'esempio", () => {
  const hand = oneHand("example.txt");
  const steps = buildReplay(hand);

  it("un passo per ogni evento, nell'ordine del testo", () => {
    expect(steps.map((s) => s.text)).toEqual([
      "6 giocatori al tavolo Testtable I, bottone al posto 5",
      "EpsSix posta lo small blind €0,01",
      "AlphaOne posta il big blind €0,02",
      "Carte distribuite: HeroPlayer ha Ad Kc",
      "BetaTwo rilancia a €0,05",
      "HeroPlayer rilancia a €0,14",
      "GammaFour fa fold",
      "DeltaFive fa fold",
      "EpsSix fa fold",
      "AlphaOne chiama €0,12",
      "BetaTwo fa fold",
      "Flop: Ts 5d 9s",
      "AlphaOne fa check",
      "HeroPlayer punta €0,16",
      "AlphaOne fa fold",
      "€0,16 non chiamati tornano a HeroPlayer",
      "HeroPlayer vince €0,32 (il piatto)",
      "Fine mano · AlphaOne −€0,14, BetaTwo −€0,05, HeroPlayer +€0,18, EpsSix −€0,01 · rake €0,02",
    ]);
  });

  it("il rilancio «a» mette solo la differenza; il flop raccoglie le puntate", () => {
    const hero = (i: number) => steps[i]?.seats.find((s) => s.name === "HeroPlayer");
    expect(hero(5)).toMatchObject({ stack: 199 - 14, bet: 14, action: "rilancia a €0,14" });
    const flop = steps[11];
    expect(flop?.pot).toBe(1 + 14 + 14 + 5);
    expect(flop?.board).toEqual(["Ts", "5d", "9s"]);
    expect(flop?.seats.every((s) => s.bet === 0 && s.action === undefined)).toBe(true);
    expect(steps[10]?.seats.find((s) => s.name === "BetaTwo")?.folded).toBe(true);
  });

  it("carte: l'hero le vede sempre, nessun avversario le mostra", () => {
    for (const s of steps) {
      expect(s.seats.find((x) => x.name === "HeroPlayer")).toMatchObject({ cards: "Ad Kc", revealed: true });
      expect(s.seats.filter((x) => x.name !== "HeroPlayer").every((x) => x.cards === null)).toBe(true);
    }
  });

  it("rispetta gli invarianti", () => checkReplay(hand, steps));
});

describe("buildReplay — side pot e showdown", () => {
  const hand = oneHand("sidepot.txt");
  const steps = buildReplay(hand);

  it("esclude chi è seduto fuori", () => {
    expect(steps[0]?.seats.map((s) => s.name)).toEqual(["HeroPlayer", "Ab9//123", "ShortOne"]);
  });

  it("le carte degli avversari si scoprono solo allo showdown", () => {
    const sd = steps.findIndex((s) => s.phase === "SHOWDOWN");
    expect(steps[sd]?.text).toBe("Showdown: HeroPlayer mostra Ah Ad, Ab9//123 mostra 7c 2d, ShortOne mostra Kc Kd");
    const opp = (i: number) => steps[i]?.seats.find((s) => s.name === "ShortOne");
    expect(opp(sd - 1)).toMatchObject({ cards: "Kc Kd", revealed: false });
    expect(opp(sd)).toMatchObject({ revealed: true });
  });

  it("due vincite dell'hero, all-in segnati, board completo", () => {
    expect(steps.filter((s) => s.text.startsWith("HeroPlayer vince")).map((s) => s.text)).toEqual([
      "HeroPlayer vince €0,95 (il side pot)",
      "HeroPlayer vince €1,43 (il piatto principale)",
    ]);
    expect(steps.find((s) => s.phase === "SHOWDOWN")?.seats.filter((s) => s.allIn).map((s) => s.name)).toEqual([
      "Ab9//123", "ShortOne",
    ]);
    expect(steps.at(-1)?.board).toEqual(["2c", "5h", "9d", "Js", "3h"]);
    expect(steps.at(-1)?.seats.find((s) => s.name === "HeroPlayer")?.won).toBe(238);
  });

  it("rispetta gli invarianti", () => checkReplay(hand, steps));
});

describe("buildReplay — invarianti su tutte le mani sintetiche", () => {
  for (const file of ["example.txt", "sidepot.txt", "headsup.txt", "limp.txt"]) {
    it(file, () => {
      for (const h of handsOf(file)) checkReplay(h, buildReplay(h));
    });
  }

  it("heads-up: il bottone posta lo small blind", () => {
    const [hu] = handsOf("headsup.txt");
    if (!hu) throw new Error("fixture");
    const steps = buildReplay(hu);
    expect(steps[1]?.text).toBe("VillainHU posta lo small blind €0,01");
    expect(steps[1]?.seats.find((s) => s.name === "VillainHU")?.position).toBe("BTN");
  });
});
