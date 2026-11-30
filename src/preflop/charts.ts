/**
 * Logica del modulo preflop (SPEC §13): insiemi di mani, griglie, percentuali
 * pesate ed etichette delle celle. Funzioni pure, senza React né DOM, così il
 * tracker potrà usarle anche per confrontare le decisioni dell'hero con le tabelle.
 */
import {
  CASH_BB_VS_LIMP,
  CASH_DEEP,
  CASH_DEEP_MIX,
  CASH_DEEP_SOURCE,
  CASH_FACING,
  CASH_FACING_MIX,
  CASH_FACING_SOURCE,
  CASH_REACT3,
  CASH_REACT3_MIX,
  CASH_REACT3_SOURCE,
  CASH_REACT4,
  CASH_SQUEEZE,
  REACT3_BASE,
  REACT3_LABEL,
  REACT4_LABEL,
  SQUEEZE_LABEL,
  type Hand,
  type Mix,
  type Mode,
  type Range,
} from "./data";

export type { Hand, Mix, Mode } from "./data";

/** Categoria di una cella: Rilancia, al limite (B), Call, Limp, check (K), Mista, Fold. */
export type CatId = "R" | "B" | "C" | "L" | "K" | "M" | "F";

export interface Cat {
  id: CatId;
  label: string;
  set: Set<Hand>;
  /** Percentuale pesata già calcolata; se manca vale quella dell'insieme. */
  pct?: number;
}

export interface Chart {
  title: string;
  cats: Cat[];
  /** Frequenze delle mani miste (categoria M). */
  freq?: Record<Hand, Mix>;
  /** Categoria del resto delle mani miste, se non è il fold (es. check). */
  rest?: CatId;
  /** Categoria della seconda azione delle mani miste (default: limp). */
  second?: CatId;
  /** Nome della prima azione delle mani miste (default: «Rilancia»). */
  firstLabel?: string;
  extra?: string;
}

/** Valore di una tabella per chiave; una chiave assente è un errore di programmazione. */
function at<T>(table: Record<string, T>, key: string): T {
  const v = table[key];
  if (v === undefined) throw new Error(`Scenario preflop sconosciuto: ${key}`);
  return v;
}

/* --- Mani */

export const RANKS = "AKQJT98765432";
/** Mano nella cella (riga i, colonna j): coppie sulla diagonale, suited sopra, offsuit sotto. */
export const handAt = (i: number, j: number): Hand =>
  i === j ? RANKS[i]! + RANKS[j]! : i < j ? RANKS[i]! + RANKS[j]! + "s" : RANKS[j]! + RANKS[i]! + "o";
export const ALL_HANDS: Hand[] = Array.from({ length: 169 }, (_, k) => handAt(Math.floor(k / 13), k % 13));
export const combosOf = (h: Hand): number => (h.length === 2 ? 6 : h.endsWith("s") ? 4 : 12);
export const toSet = (s: Range | null | undefined): Set<Hand> => new Set(String(s || "").split(/\s+/).filter(Boolean));
/** Quota delle 1326 combinazioni coperta dall'insieme, in %. */
export const pctOfSet = (set: Iterable<Hand>): number => {
  let n = 0;
  for (const h of set) n += combosOf(h);
  return (n / 1326) * 100;
};
export const fmtPct = (x: number): string => x.toFixed(1).replace(".", ",") + "%";

export const SETS = {
  deep: Object.fromEntries(
    Object.entries(CASH_DEEP).map(([k, v]) => [k, { raise: toSet(v.raise), border: toSet(v.border), limp: toSet(v.limp) }]),
  ),
  facing: Object.fromEntries(Object.entries(CASH_FACING).map(([k, v]) => [k, { three: toSet(v.three), call: toSet(v.call) }])),
  react3: Object.fromEntries(Object.entries(CASH_REACT3).map(([k, v]) => [k, { four: toSet(v.four), call: toSet(v.call) }])),
  react4: Object.fromEntries(Object.entries(CASH_REACT4).map(([k, v]) => [k, { shove: toSet(v.shove), call: toSet(v.call) }])),
  squeeze: Object.fromEntries(
    Object.entries(CASH_SQUEEZE).map(([k, v]) => [k, { squeeze: toSet(v.squeeze), call: toSet(v.call) }]),
  ),
};

/* --- Colori ed etichette delle celle (variabili del tema, src/ui/theme.css) */

export const CAT_COLOR: Record<CatId, string> = {
  R: "var(--cell-raise)",
  B: "var(--gold)",
  C: "var(--cell-call)",
  L: "var(--clear)",
  K: "var(--clear)",
  M: "var(--cell-raise)",
  F: "var(--ink-soft)",
};
const FOLD_BG = "var(--ink)";

/** Una frequenza mista è un numero (rilancio %) oppure { r, l }. */
export const freqOf = (v: Mix): { r: number; l: number } => (typeof v === "number" ? { r: v, l: 0 } : v);
/** Quota pesata (in % delle 1326 combinazioni) della parte r o l delle mani miste. */
export const mixPct = (mix: Record<Hand, Mix> | undefined, part: "r" | "l" = "r"): number =>
  (Object.entries(mix || {}).reduce((a, [h, f]) => a + (combosOf(h) * freqOf(f)[part]) / 100, 0) / 1326) * 100;

function catById(chart: Chart, id: CatId): Cat {
  const c = chart.cats.find((x) => x.id === id);
  if (!c) throw new Error(`Categoria ${id} assente in «${chart.title}»`);
  return c;
}

function mixOf(chart: Chart, h: Hand): { r: number; l: number } {
  const f = chart.freq?.[h];
  return f === undefined ? { r: 0, l: 0 } : freqOf(f);
}

/** Etichetta dell'azione: «Fold», «Rilancia», oppure le frequenze di una mano mista. */
export const catLabel = (chart: Chart, c: CatId, h: Hand): string => {
  if (c === "F") return "Fold";
  if (c !== "M") return catById(chart, c).label;
  const { r, l } = mixOf(chart, h);
  const rest = chart.rest ? catById(chart, chart.rest).label + " " + (100 - r - l) + "%" : "";
  const first = chart.firstLabel || "Rilancia";
  const second = chart.second ? catById(chart, chart.second).label : "Limp";
  return [r ? first + " " + r + "%" : "", l ? second + " " + l + "%" : "", rest].filter(Boolean).join(" · ");
};

/** Sfondo della cella: colore pieno, o riempimento proporzionale per le mani miste. */
export const cellBackground = (chart: Chart, c: CatId, h: Hand): string => {
  if (c !== "M") return c === "F" ? FOLD_BG : CAT_COLOR[c];
  const { r, l } = mixOf(chart, h);
  const tail = chart.rest ? CAT_COLOR[chart.rest] : FOLD_BG;
  const mid = chart.second ? CAT_COLOR[chart.second] : CAT_COLOR.L;
  const red = CAT_COLOR.R;
  return `linear-gradient(to right, ${red} ${r}%, ${mid} ${r}%, ${mid} ${r + l}%, ${tail} ${r + l}%)`;
};

/* --- Percentuali */

/** Frequenza (0-100) con cui la posizione rilancia la mano in apertura. */
export function openFreqOf(pos: string, h: Hand): number {
  const d = at(SETS.deep, pos);
  if (d.raise.has(h) || d.border.has(h)) return 100;
  const m = (CASH_DEEP_MIX[pos] || {})[h];
  return m !== undefined ? freqOf(m).r : 0;
}

export function limpPctFor(pos: string): number {
  const d = at(SETS.deep, pos);
  return pctOfSet(d.limp) + mixPct(CASH_DEEP_MIX[pos], "l");
}

export function openPctFor(pos: string): number {
  const d = at(SETS.deep, pos);
  return pctOfSet(new Set([...d.raise, ...d.border])) + mixPct(CASH_DEEP_MIX[pos]);
}

/**
 * Reazione a una 3-bet da tabella con frequenze miste: quote (in %) del range di
 * rilancio con cui fai 4-bet e call, pesate per la frequenza di apertura di ogni mano.
 */
export function react3Shares(key: string): { four: number; call: number } {
  const d = at(SETS.react3, key);
  const mix = CASH_REACT3_MIX[key] || {};
  const pos = at(REACT3_BASE, key);
  let base = 0;
  let four = 0;
  let call = 0;
  for (const h of ALL_HANDS) {
    const o = openFreqOf(pos, h) * combosOf(h);
    if (!o) continue;
    base += o;
    const m = mix[h];
    const f = d.four.has(h) ? { r: 100, l: 0 } : d.call.has(h) ? { r: 0, l: 100 } : freqOf(m ?? 0);
    four += (o * f.r) / 100;
    call += (o * f.l) / 100;
  }
  return { four: (four / base) * 100, call: (call / base) * 100 };
}

/* --- Tabelle */

function aperturaChart(key: string): Chart {
  if (key === "BB_LIMP") {
    const raise = toSet(CASH_BB_VS_LIMP.raise);
    const mix = CASH_BB_VS_LIMP.mix;
    const check = new Set(ALL_HANDS.filter((h) => !raise.has(h) && !(h in mix)));
    const rPct = pctOfSet(raise) + mixPct(mix);
    return {
      title: "Grande buio contro il limp del piccolo buio",
      cats: [
        { id: "R", label: "Rilancia", set: raise },
        { id: "M", label: "Mista", set: new Set(Object.keys(mix)), pct: mixPct(mix) },
        { id: "K", label: "Check", set: check, pct: 100 - rPct },
      ],
      freq: mix,
      rest: "K",
      extra: CASH_BB_VS_LIMP.source + " In tutto rilanci circa il " + fmtPct(rPct) + " delle mani.",
    };
  }
  const d = at(SETS.deep, key);
  const mix = CASH_DEEP_MIX[key];
  if (mix) {
    return {
      title: "Apertura da " + key,
      cats: [
        { id: "R", label: "Rilancia", set: d.raise },
        ...(d.limp.size ? [{ id: "L" as const, label: "Limp", set: d.limp }] : []),
        { id: "M", label: "Mista", set: new Set(Object.keys(mix)), pct: mixPct(mix) },
      ],
      freq: mix,
      extra:
        (CASH_DEEP_SOURCE[key] ?? "") +
        (limpPctFor(key) > 0
          ? " In tutto rilanci circa il " +
            fmtPct(openPctFor(key)) +
            " delle mani e fai limp con circa il " +
            fmtPct(limpPctFor(key)) +
            "."
          : " Apri in tutto circa il " + fmtPct(openPctFor(key)) + " delle mani."),
    };
  }
  return {
    title: "Apertura da " + key,
    cats: [
      { id: "R", label: "Rilancia", set: d.raise },
      { id: "B", label: "Al limite", set: d.border },
    ],
  };
}

function facingChart(key: string): Chart {
  const [hero, opener] = key.split("_");
  const title = hero + " contro il rilancio di " + opener;
  const d = at(SETS.facing, key);
  const mix = CASH_FACING_MIX[key];
  if (mix) {
    const three = pctOfSet(d.three) + mixPct(mix, "r");
    const call = pctOfSet(d.call) + mixPct(mix, "l");
    const mixed = new Set(Object.keys(mix));
    return {
      title,
      cats: [
        { id: "R", label: "3-bet", set: d.three, pct: three },
        { id: "C", label: "Call", set: d.call, pct: call },
        { id: "M", label: "Mista", set: mixed, pct: pctOfSet(mixed) },
      ],
      freq: mix,
      second: "C",
      firstLabel: "3-bet",
      extra:
        (CASH_FACING_SOURCE[key] ?? "") +
        " In tutto 3-betti circa il " +
        fmtPct(three) +
        " delle mani e chiami circa il " +
        fmtPct(call) +
        ".",
    };
  }
  return {
    title,
    cats: [
      { id: "R", label: "3-bet", set: d.three },
      { id: "C", label: "Call", set: d.call },
    ],
  };
}

function react3Chart(key: string): Chart {
  const d = at(SETS.react3, key);
  const title = "Hai aperto: " + at(REACT3_LABEL, key);
  const mix = CASH_REACT3_MIX[key];
  if (mix) {
    const { four, call } = react3Shares(key);
    const mixed = new Set(Object.keys(mix));
    return {
      title,
      cats: [
        { id: "R", label: "4-bet", set: d.four },
        { id: "C", label: "Call", set: d.call },
        { id: "M", label: "Mista", set: mixed, pct: pctOfSet(mixed) },
      ],
      freq: mix,
      second: "C",
      firstLabel: "4-bet",
      extra:
        (CASH_REACT3_SOURCE[key] ?? "") +
        " Del tuo range di rilancio fai 4-bet con circa il " +
        Math.round(four) +
        "%, chiami con circa il " +
        Math.round(call) +
        "% e foldi il resto.",
    };
  }
  const base = openPctFor(at(REACT3_BASE, key));
  const cont = ((pctOfSet(d.four) + pctOfSet(d.call)) / base) * 100;
  return {
    title,
    cats: [
      { id: "R", label: "4-bet", set: d.four },
      { id: "C", label: "Call", set: d.call },
    ],
    extra: "Apri il " + fmtPct(base) + " delle mani e continui con circa il " + Math.round(cont) + "% del tuo range di apertura.",
  };
}

/** Tabella di uno scenario: titolo, categorie con i loro insiemi, frequenze miste e nota. */
export function chartFor(mode: Mode, key: string): Chart {
  switch (mode) {
    case "apertura":
      return aperturaChart(key);
    case "facing":
      return facingChart(key);
    case "react3":
      return react3Chart(key);
    case "react4": {
      const d = at(SETS.react4, key);
      return {
        title: "Hai fatto 3-bet: " + at(REACT4_LABEL, key).toLowerCase(),
        cats: [
          { id: "R", label: "5-bet all-in", set: d.shove },
          { id: "C", label: "Call", set: d.call },
        ],
      };
    }
    case "squeeze": {
      const d = at(SETS.squeeze, key);
      return {
        title: at(SQUEEZE_LABEL, key),
        cats: [
          { id: "R", label: "Squeeze", set: d.squeeze },
          { id: "C", label: "Call", set: d.call },
        ],
      };
    }
  }
}

export function scenarioKeys(mode: Mode): string[] {
  if (mode === "apertura") return ["UTG", "HJ", "CO", "BTN", "SB", "BB_LIMP"];
  if (mode === "facing") return Object.keys(CASH_FACING);
  if (mode === "react3") return Object.keys(CASH_REACT3);
  if (mode === "react4") return Object.keys(CASH_REACT4);
  return Object.keys(CASH_SQUEEZE);
}

export function scenarioLabel(mode: Mode, key: string): string {
  if (mode === "apertura") return key === "BB_LIMP" ? "BB contro limp del SB" : key;
  if (mode === "facing") {
    const [h, o] = key.split("_");
    return h + " contro " + o;
  }
  if (mode === "react3") return at(REACT3_LABEL, key);
  if (mode === "react4") return at(REACT4_LABEL, key);
  return at(SQUEEZE_LABEL, key);
}

export function catOfHand(chart: Chart, h: Hand): CatId {
  for (const c of chart.cats) if (c.set.has(h)) return c.id;
  return "F";
}
