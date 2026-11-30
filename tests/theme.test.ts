// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CAT_COLOR } from "../src/preflop/charts";
import { contrastRatio } from "../src/ui/cards";
import { applyTheme, parseTheme, resolveTheme, THEME_STORAGE_KEY } from "../src/ui/theme";

const css = readFileSync(join(__dirname, "../src/ui/theme.css"), "utf8");
const html = readFileSync(join(__dirname, "../index.html"), "utf8");
const preflopCss = readFileSync(join(__dirname, "../src/preflop/PreflopView.module.css"), "utf8");

/** Variabili colore "#rrggbb" del primo blocco che inizia con `selector {`. */
function vars(selector: string): Record<string, string> {
  const start = css.indexOf(`${selector} {`);
  if (start < 0) throw new Error(`Blocco ${selector} non trovato`);
  const block = css.slice(start, css.indexOf("}", start));
  const out: Record<string, string> = {};
  for (const m of block.matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)) out[m[1]!] = m[2]!;
  return out;
}

const dark = vars(":root");
const light = vars(':root[data-theme="light"]');
const THEMES = { scuro: dark, chiaro: { ...dark, ...light } };

/** [testo, fondo] per il testo normale (≥ 4,5:1). */
const TEXT_PAIRS: [string, string][] = [
  ["paper", "ink"], ["paper", "ink-soft"], ["paper", "ink-line"], ["paper", "pine"],
  ["paper-dim", "ink"], ["paper-dim", "ink-soft"],
  ["muted-text", "ink"], ["muted-text", "ink-soft"],
  ["gold", "ink"], ["gold", "ink-soft"],
  ["clear", "ink"], ["clear", "ink-soft"],
  ["red-text", "ink"], ["red-text", "ink-soft"],
  ["ink", "gold"], // pulsante principale, puntate nel replayer, tag attivi
  ["ink", "paper"], // tooltip e bottone del dealer
];

/** [testo, fondo] nelle celle della griglia Preflop (≥ 4,5:1). */
const CELL_PAIRS: [string, string][] = [
  ["cell-text", "cell-raise"], // rilancio e parte rossa delle mani miste
  ["cell-text", "cell-call"],
  ["cell-text-dark", "gold"], // al limite
  ["cell-text-dark", "clear"], // limp e check
];

/** Linee del grafico sul fondo del riquadro (elementi grafici, ≥ 3:1). */
const LINE_COLORS = ["gold", "blue", "red-text", "paper"];

describe("contrasto dei temi", () => {
  for (const [name, t] of Object.entries(THEMES)) {
    it(`tema ${name}: testo ≥ 4,5:1 sui fondi`, () => {
      for (const [fg, bg] of TEXT_PAIRS) {
        expect(t[fg], fg).toBeDefined();
        expect(t[bg], bg).toBeDefined();
        expect(contrastRatio(t[fg]!, t[bg]!), `--${fg} su --${bg}`).toBeGreaterThanOrEqual(4.5);
      }
    });

    it(`tema ${name}: testo delle celle Preflop ≥ 4,5:1`, () => {
      for (const [fg, bg] of CELL_PAIRS) {
        expect(t[fg], fg).toBeDefined();
        expect(t[bg], bg).toBeDefined();
        expect(contrastRatio(t[fg]!, t[bg]!), `--${fg} su --${bg}`).toBeGreaterThanOrEqual(4.5);
      }
    });

    it(`tema ${name}: linee del grafico ≥ 3:1`, () => {
      for (const c of LINE_COLORS) {
        expect(contrastRatio(t[c]!, t["ink-soft"]!), `--${c}`).toBeGreaterThanOrEqual(3);
      }
    });
  }

  it("il tema chiaro ridefinisce tutti i colori", () => {
    expect(Object.keys(light).sort()).toEqual(Object.keys(dark).sort());
  });

  it("le celle Preflop usano le variabili dedicate", () => {
    expect(CAT_COLOR.R).toBe("var(--cell-raise)");
    expect(CAT_COLOR.M).toBe("var(--cell-raise)");
    expect(CAT_COLOR.C).toBe("var(--cell-call)");
    expect(preflopCss).toMatch(/\.cell \{[^}]*color: var\(--cell-text\);/);
    expect(preflopCss).toMatch(/\.cell\[data-cat="K"\] \{\s*color: var\(--cell-text-dark\);/);
  });

  it("le carte restano chiare in entrambi i temi", () => {
    const card = css.slice(css.indexOf(".playing-card {"));
    expect(card).toMatch(/background: #f1e8d6;/);
    expect(card).toMatch(/color: #14181c;/);
  });

  it("testo chiaro sul panno verde del replayer", () => {
    expect(contrastRatio("#f1e8d6", "#3e6353")).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio("#e4d9c0", "#3e6353")).toBeGreaterThanOrEqual(4.5);
  });
});

describe("preferenza del tema", () => {
  it("valori sconosciuti diventano automatico", () => {
    expect(parseTheme("light")).toBe("light");
    expect(parseTheme("dark")).toBe("dark");
    expect(parseTheme(null)).toBe("auto");
    expect(parseTheme("viola")).toBe("auto");
  });

  it("automatico segue il sistema", () => {
    expect(resolveTheme("auto", true)).toBe("light");
    expect(resolveTheme("auto", false)).toBe("dark");
    expect(resolveTheme("dark", true)).toBe("dark");
    expect(resolveTheme("light", false)).toBe("light");
  });
});

describe("applicazione del tema", () => {
  let systemLight = false;
  const matchMedia = (query: string) =>
    ({ matches: query.includes("light") && systemLight, addEventListener() {}, removeEventListener() {} }) as unknown as MediaQueryList;

  beforeEach(() => {
    systemLight = false;
    vi.stubGlobal("matchMedia", matchMedia);
    localStorage.clear();
    delete document.documentElement.dataset.theme;
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  /** Esegue lo script in linea di index.html, come fa il browser prima del primo disegno. */
  const runInlineScript = () => {
    const m = html.match(/<script>([\s\S]*?)<\/script>/);
    expect(m).not.toBeNull();
    new Function(m![1]!)();
    return document.documentElement.dataset.theme;
  };

  it("applyTheme imposta data-theme e la copia in localStorage", () => {
    applyTheme("light");
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
    systemLight = true;
    applyTheme("auto");
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("auto");
  });

  it("lo script di index.html legge la stessa chiave", () => {
    expect(runInlineScript()).toBe("dark");
    systemLight = true;
    expect(runInlineScript()).toBe("light");
    localStorage.setItem(THEME_STORAGE_KEY, "dark");
    expect(runInlineScript()).toBe("dark");
    systemLight = false;
    localStorage.setItem(THEME_STORAGE_KEY, "light");
    expect(runInlineScript()).toBe("light");
  });

  it("senza localStorage lo script ripiega su automatico", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("bloccato");
    });
    systemLight = true;
    expect(runInlineScript()).toBe("light");
  });
});
