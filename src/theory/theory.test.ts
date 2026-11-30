import { describe, expect, it } from "vitest";
import { MAP, STATUS_LABEL, STATUS_ORDER, THEORY, type Status } from "./data";
import { comingSoon, entryInfo, matches, overallStatus, setEntryStatus } from "./links";

const topics = MAP.flatMap((a) => a.modules.flatMap((m) => m.topics));
const titlesFor = (q: string) => THEORY.filter((e) => matches(e, q)).map((e) => e.title);

// SPEC §15.6: valori di riferimento
describe("dati", () => {
  it("61 voci con id unici, 4 macroaree, 63 argomenti con id unici", () => {
    expect(THEORY).toHaveLength(61);
    expect(new Set(THEORY.map((e) => e.id)).size).toBe(61);
    expect(MAP).toHaveLength(4);
    expect(topics).toHaveLength(63);
    expect(new Set(topics.map((t) => t.id)).size).toBe(63);
  });

  it("argomenti per macroarea: m1 13, m2 19, m3 12, m4 19, tutti collegati a una voce", () => {
    const perArea = Object.fromEntries(MAP.map((a) => [a.id, a.modules.flatMap((m) => m.topics).length]));
    expect(perArea).toEqual({ m1: 13, m2: 19, m3: 12, m4: 19 });
    for (const t of topics) expect(t.entries?.length ?? 0, t.id).toBeGreaterThan(0);
  });

  it("voci per modulo", () => {
    const perModule: Record<string, number> = {};
    for (const e of THEORY) perModule[e.modulo] = (perModule[e.modulo] ?? 0) + 1;
    expect(perModule).toEqual({
      Fondamenti: 13,
      "Preflop · Unopened": 3,
      "Preflop · 3-bet": 2,
      "Preflop · Reazioni alle 3-bet": 6,
      "Preflop · Reazioni alle 4-bet": 2,
      "Preflop · Difesa del BB": 4,
      "Postflop · Accenni": 7,
      "Postflop · Albero di size": 5,
      "Analisi del tavolo · HUD": 12,
      "Analisi del tavolo · Table Score": 7,
    });
  });

  it("ogni voce è citata da un argomento e ogni collegamento punta a una voce esistente", () => {
    const ids = new Set(THEORY.map((e) => e.id));
    const cited = new Set(topics.flatMap((t) => t.entries ?? []));
    for (const id of cited) expect(ids.has(id), id).toBe(true);
    for (const id of ids) expect(cited.has(id), id).toBe(true);
  });

  it("21 voci hanno un esempio", () => {
    expect(THEORY.filter((e) => e.esempio)).toHaveLength(21);
  });

  it("paragrafi di più di 40 caratteri, senza virgolette doppie dritte", () => {
    for (const e of THEORY) {
      for (const p of e.body) expect(p.length, e.id).toBeGreaterThan(40);
      for (const text of [e.title, e.modulo, ...e.body, e.esempio ?? ""]) expect(text, e.id).not.toContain('"');
    }
  });

  it("stati di studio", () => {
    expect(STATUS_ORDER).toEqual(["todo", "studying", "clear"]);
    expect(STATUS_LABEL).toEqual({ todo: "Da fare", studying: "In studio", clear: "Chiaro" });
  });
});

describe("collegamenti", () => {
  it("una voce può essere citata da più argomenti e un argomento può avere più voci", () => {
    const info = entryInfo(MAP);
    expect(info["p-bb-pol"]?.topics).toHaveLength(4);
    expect(topics.find((t) => t.id === "r3-oop")?.entries).toHaveLength(2);
    expect(Object.keys(info)).toHaveLength(61);
  });

  it("ogni voce appartiene a una sola macroarea", () => {
    const info = entryInfo(MAP);
    for (const e of THEORY) {
      const areas = new Set(
        MAP.filter((a) => a.modules.some((m) => m.topics.some((t) => t.entries?.includes(e.id)))).map((a) => a.id),
      );
      expect(areas.size, e.id).toBe(1);
      expect(info[e.id]?.area.id).toBe([...areas][0]);
    }
  });
});

describe("ricerca", () => {
  it("donk, geometrica, commissione", () => {
    // «donk» compare anche nel testo di altre voci (per esempio «Fish»)
    expect(titlesFor("donk")).toEqual(expect.arrayContaining(["Donk bet del BB", "Donk bet e limp"]));
    expect(titlesFor("geometrica")).toEqual(["Sizing postflop: piccolo, grande, overbet"]);
    expect(titlesFor("commissione")).toEqual(["Rake"]);
  });

  it("senza distinzione di maiuscole, anche nell'esempio; la ricerca vuota trova tutto", () => {
    expect(titlesFor("DONK")).toEqual(titlesFor("donk"));
    const withExample = THEORY.find((e) => e.esempio)!;
    const word = withExample.esempio!.split(/\s+/).find((w) => w.length > 6)!;
    expect(matches(withExample, word.toUpperCase())).toBe(true);
    expect(THEORY.every((e) => matches(e, "  "))).toBe(true);
  });
});

describe("stato di studio", () => {
  it("setEntryStatus imposta lo stato su tutti gli argomenti collegati", () => {
    const patch = setEntryStatus("p-bb-pol", "clear");
    expect(Object.keys(patch)).toHaveLength(4);
    expect(Object.values(patch).every((s) => s === "clear")).toBe(true);
    expect(overallStatus("p-bb-pol", patch)).toBe("clear");
  });

  it("un argomento in «studying» e uno in «todo»: stato complessivo «studying»", () => {
    // nessuna voce ha esattamente due argomenti: si usa p-bb-pol (quattro), con due stati salvati
    const [first, second] = entryInfo(MAP)["p-bb-pol"]!.topics;
    const status: Record<string, Status> = { [first!.id]: "studying", [second!.id]: "todo" };
    expect(overallStatus("p-bb-pol", status)).toBe("studying");
  });

  it("senza stato salvato vale «todo»; «clear» solo se tutti sono chiari", () => {
    expect(overallStatus("p-bb-pol", {})).toBe("todo");
    const patch = setEntryStatus("p-bb-pol", "clear");
    const [one] = Object.keys(patch);
    expect(overallStatus("p-bb-pol", { ...patch, [one!]: "todo" })).toBe("studying");
  });
});

describe("in preparazione", () => {
  it("comingSoon(MAP) è vuoto", () => {
    expect(comingSoon(MAP)).toEqual([]);
  });

  it("riporta gli argomenti senza voci", () => {
    const area = MAP[0]!;
    const map = [{ ...area, modules: [{ id: "x", title: "X", topics: [{ id: "nuovo", label: "Nuovo argomento" }] }] }];
    expect(comingSoon(map)).toEqual([{ area: map[0], topics: [{ id: "nuovo", label: "Nuovo argomento" }] }]);
  });
});
