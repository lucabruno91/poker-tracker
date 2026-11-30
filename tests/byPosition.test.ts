import { describe, expect, it } from "vitest";
import { playerByPosition } from "../src/stats/byPosition";
import { sumCounters } from "../src/stats/aggregate";
import { summarizePlayers } from "../src/stats/players";
import { buildSessions } from "../src/stats/sessions";
import { handsOf } from "./helpers";

const all = ["example.txt", "sidepot.txt", "headsup.txt", "limp.txt"].flatMap(handsOf);

describe("playerByPosition", () => {
  const rows = playerByPosition(all, "HeroPlayer");

  it("raggruppa per posizione nell'ordine di azione", () => {
    expect(rows.map((r) => [r.position, r.counters.hands])).toEqual([
      ["HJ", 1], ["CO", 1], ["BTN", 1], ["SB", 1], ["BB", 2],
    ]);
  });

  it("la somma delle posizioni dà i totali dell'hero", () => {
    const totals = buildSessions(all, "HeroPlayer").map((s) => s.hero);
    expect(sumCounters(rows.map((r) => r.counters))).toEqual(sumCounters(totals));
    const netBb = rows.reduce((a, r) => a + r.netBb, 0);
    expect(netBb).toBeCloseTo((18 + 138 - 2 - 200 + 2 + 1) / 2, 10);
  });

  it("in heads-up solo BTN e BB", () => {
    const hu = playerByPosition(handsOf("headsup.txt"), "VillainHU");
    expect(hu.map((r) => r.position)).toEqual(["BTN", "BB"]);
  });

  it("avversario: contatori e risultato dalle sue mani, senza le sue carte", () => {
    const villain = playerByPosition(all, "VillainHU");
    expect(villain.map((r) => [r.position, r.counters.hands, r.counters.vpip, r.counters.pfr])).toEqual([
      ["BTN", 2, 1, 1],
      ["BB", 1, 0, 0],
    ]);
    // BTN: +€1,90 nel piatto vinto, −€0,01 nella mano foldata; BB: −€0,02.
    expect(villain[0]?.netBb).toBeCloseTo((190 - 1) / 2, 10);
    expect(villain[1]?.netBb).toBeCloseTo(-2 / 2, 10);
  });

  it("per ogni giocatore la somma delle posizioni dà i suoi totali", () => {
    const players = summarizePlayers(all);
    expect(players.size).toBeGreaterThan(1);
    for (const [name, p] of players) {
      const r = playerByPosition(all, name);
      expect(sumCounters(r.map((x) => x.counters))).toEqual(p.counters);
      const expectedBb = all.reduce((a, h) => a + (h.net[name] ?? 0) / h.bb, 0);
      expect(r.reduce((a, x) => a + x.netBb, 0)).toBeCloseTo(expectedBb, 10);
    }
  });

  it("giocatore assente: nessuna riga", () => {
    expect(playerByPosition(all, "Nessuno")).toEqual([]);
  });
});
