import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { PokerDB } from "../src/db/schema";
import { clearAllData, exportBackup, parseBackup, restoreBackup } from "../src/db/backup";
import { applyStudyProgress, parseStudyProgress, saveStudyStatus, studyStatusMap } from "../src/db/study";
import { overallStatus, setEntryStatus } from "../src/theory/links";

let database: PokerDB;
let n = 0;

beforeEach(async () => {
  database = new PokerDB(`study-${n++}`);
  await database.open();
});

afterEach(async () => {
  await database.delete();
});

describe("tabella study", () => {
  it("«Segna come» salva lo stato su tutti gli argomenti della voce, senza toccare le note", async () => {
    await database.study.put({ topicId: "bb-pol-utg", status: "todo", note: "rivedere" });
    const patch = setEntryStatus("p-bb-pol", "clear");
    await saveStudyStatus(database, patch);
    const status = studyStatusMap(await database.study.toArray());
    expect(Object.keys(patch).sort()).toEqual(["bb-pol-btn", "bb-pol-co", "bb-pol-sb", "bb-pol-utg"]);
    expect(overallStatus("p-bb-pol", status)).toBe("clear");
    expect(await database.study.count()).toBe(4);
    expect(await database.study.get("bb-pol-utg")).toEqual({ topicId: "bb-pol-utg", status: "clear", note: "rivedere" });
  });
});

describe("import dei progressi dall'app di studio", () => {
  const file = (data: unknown) => JSON.stringify(data);

  it("legge stato e note, scarta valori non validi e ignora gli altri dati dell'app", () => {
    const { progress, errors } = parseStudyProgress(
      file({
        status: { comb: "clear", equity: "studying", x: "boh" },
        notes: { comb: "ok", equity: 3 },
        players: { Qualcuno: { label: "Fish" } },
      }),
    );
    expect(progress.status).toEqual({ comb: "clear", equity: "studying" });
    expect(progress.notes).toEqual({ comb: "ok" });
    expect(errors).toHaveLength(2);
  });

  it("rifiuta un file che non è JSON o non ha la forma attesa", () => {
    expect(parseStudyProgress("{").errors[0]).toMatch(/JSON/);
    expect(parseStudyProgress("[]").errors[0]).toMatch(/formato/i);
  });

  it("unisce: per ogni argomento vince il valore importato, il resto si conserva", async () => {
    await database.study.bulkPut([
      { topicId: "comb", status: "todo", note: "vecchia" },
      { topicId: "equity", status: "clear", note: "mia" },
      { topicId: "mdf", status: "studying" },
    ]);
    const { progress } = parseStudyProgress(
      file({ status: { comb: "clear", equity: "studying", sconosciuto: "clear" }, notes: { comb: "nuova", potodds: "nota" } }),
    );
    const r = await applyStudyProgress(database, progress);
    expect(r).toEqual({ topics: 3, ignored: ["sconosciuto"] });
    const rows = Object.fromEntries((await database.study.toArray()).map((s) => [s.topicId, s]));
    expect(rows.comb).toEqual({ topicId: "comb", status: "clear", note: "nuova" });
    expect(rows.equity).toEqual({ topicId: "equity", status: "studying", note: "mia" });
    expect(rows.mdf).toEqual({ topicId: "mdf", status: "studying" });
    expect(rows.potodds).toEqual({ topicId: "potodds", status: "todo", note: "nota" });
    expect(rows.sconosciuto).toBeUndefined();
  });
});

describe("backup", () => {
  it("include la tabella study e la ripristina", async () => {
    await database.study.put({ topicId: "comb", status: "clear", note: "ok" });
    const backup = parseBackup(JSON.stringify(await exportBackup(database)));
    expect(backup.version).toBe(3);
    expect(backup.study).toEqual([{ topicId: "comb", status: "clear", note: "ok" }]);
    await clearAllData(database);
    expect(await database.study.count()).toBe(0);
    await restoreBackup(database, backup, "replace");
    expect(await database.study.get("comb")).toEqual({ topicId: "comb", status: "clear", note: "ok" });
  });

  it("nell'unione vince lo stato attuale; i backup senza study si importano ancora", async () => {
    await database.study.put({ topicId: "comb", status: "studying" });
    const backup = parseBackup(JSON.stringify(await exportBackup(database)));
    backup.study = [
      { topicId: "comb", status: "clear" },
      { topicId: "equity", status: "clear" },
    ];
    await restoreBackup(database, backup, "merge");
    expect((await database.study.get("comb"))?.status).toBe("studying");
    expect((await database.study.get("equity"))?.status).toBe("clear");

    const v2 = { version: 2, exportedAt: "", hands: [], sessions: [], profiles: [], settings: [], handNotes: [] };
    expect(parseBackup(JSON.stringify(v2)).study).toEqual([]);
    expect(() => parseBackup(JSON.stringify({ ...v2, version: 3 }))).toThrow(/study/);
  });
});
