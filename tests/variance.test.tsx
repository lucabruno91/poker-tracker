// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { handResults, handsForMargin, normalCdf, winrateConfidence, Z95 } from "../src/stats/variance";
import { formatInt, roughly, WinrateConfidenceBox } from "../src/ui/WinrateConfidence";

afterEach(cleanup);

/** Serie cumulata da una lista di risultati per mano. */
function cumulate(results: number[]): number[] {
  let acc = 0;
  return results.map((r) => (acc += r));
}

describe("affidabilità del bb/100 (SPEC §6.17)", () => {
  it("risultati per mano dalla serie cumulata", () => {
    expect(handResults([2, 1, 5])).toEqual([2, -1, 4]);
    expect(handResults([])).toEqual([]);
  });

  it("funzione di ripartizione della normale", () => {
    expect(normalCdf(0)).toBeCloseTo(0.5, 7);
    expect(normalCdf(Z95)).toBeCloseTo(0.975, 6);
    expect(normalCdf(-1)).toBeCloseTo(0.158655, 6);
    expect(normalCdf(3)).toBeCloseTo(0.99865, 5);
  });

  it("media, deviazione standard campionaria, intervallo e probabilità", () => {
    // +1 e −1 alternati su 100 mani: media 0, varianza 100/99.
    const results = Array.from({ length: 100 }, (_, i) => (i % 2 === 0 ? 1 : -1));
    const ci = winrateConfidence(results)!;
    expect(ci.hands).toBe(100);
    expect(ci.bb100).toBeCloseTo(0, 12);
    expect(ci.sd100).toBeCloseTo(10 * Math.sqrt(100 / 99), 12);
    expect(ci.se100).toBeCloseTo(ci.sd100, 12); // 10 × sd100 / √100
    expect(ci.low).toBeCloseTo(-Z95 * ci.se100, 12);
    expect(ci.high).toBeCloseTo(Z95 * ci.se100, 12);
    expect(ci.pPositive).toBeCloseTo(0.5, 7);
  });

  it("casi limite: meno di due mani, risultati tutti uguali", () => {
    expect(winrateConfidence([])).toBeNull();
    expect(winrateConfidence([3])).toBeNull();
    const flat = winrateConfidence([1, 1, 1])!;
    expect(flat.sd100).toBe(0);
    expect([flat.low, flat.bb100, flat.high]).toEqual([100, 100, 100]);
    expect(flat.pPositive).toBe(1);
    expect(winrateConfidence([-1, -1])!.pPositive).toBe(0);
    expect(winrateConfidence([0, 0])!.pPositive).toBe(0.5);
  });

  it("mani necessarie per un margine dato", () => {
    const n = handsForMargin(100, 5);
    expect(n).toBe(153_659); // (1,96 × 10 × 100 / 5)²
    expect((Z95 * 10 * 100) / Math.sqrt(n)).toBeLessThanOrEqual(5);
    expect((Z95 * 10 * 100) / Math.sqrt(n - 1)).toBeGreaterThan(5);
  });

  it("formattazione dei numeri «circa»", () => {
    expect(roughly(153_659)).toBe(150_000);
    expect(roughly(1_234)).toBe(1_200);
    expect(roughly(57.2)).toBe(58);
    expect(formatInt(153_659)).toBe("153.659");
    expect(formatInt(999)).toBe("999");
    expect(formatInt(1_000_000)).toBe("1.000.000");
  });
});

describe("riquadro «Quanto è affidabile il bb/100»", () => {
  it("sotto le 100 mani chiede più mani", () => {
    render(<WinrateConfidenceBox cumulative={cumulate([1, -1, 2])} />);
    expect(screen.getByText(/Servono almeno 100 mani/).textContent).toContain("ora 3");
  });

  it("mostra bb/100, intervallo, deviazione standard, probabilità e mani necessarie", () => {
    // 200 mani: +3 e −1 alternati → media +1 bb a mano (+100 bb/100), sd = 2·√(200/199) ≈ 2,005 → 20,05 bb/100.
    const results = Array.from({ length: 200 }, (_, i) => (i % 2 === 0 ? 3 : -1));
    const ci = winrateConfidence(results)!;
    const { container } = render(<WinrateConfidenceBox cumulative={cumulate(results)} />);
    const text = container.textContent ?? "";
    expect(text).toContain("bb/100 +100,0");
    expect(text).toContain(`da +${(ci.low).toFixed(1).replace(".", ",")} a +${ci.high.toFixed(1).replace(".", ",")}`);
    expect(text).toContain("Deviazione standard: 20,1 bb/100");
    expect(text).toContain("Probabilità che tu sia un giocatore vincente: 100%");
    expect(text).toContain("servono circa 6.200 mani (ne hai 200)");
  });
});
