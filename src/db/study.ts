import { MAP, STATUS_ORDER, type Status } from "../theory/data";
import type { StatusMap } from "../theory/links";
import type { PokerDB, StudyRow } from "./schema";

/** Progressi salvati dall'app di studio: `{ status: { topicId: Status }, notes: { topicId: string } }`. */
export interface StudyProgress {
  status: StatusMap;
  notes: Record<string, string>;
}

export interface StudyProgressParse {
  progress: StudyProgress;
  errors: string[];
}

const TOPIC_IDS = new Set(MAP.flatMap((a) => a.modules.flatMap((m) => m.topics.map((t) => t.id))));
const isStatus = (x: unknown): x is Status => STATUS_ORDER.includes(x as Status);
const isRecord = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);

/** Stato per argomento, dalle righe della tabella `study`. */
export function studyStatusMap(rows: StudyRow[]): StatusMap {
  return Object.fromEntries(rows.map((r) => [r.topicId, r.status]));
}

/**
 * Legge il file dei progressi dell'app di studio. Gli altri dati che l'app salva
 * nello stesso file (per esempio gli avversari) si ignorano.
 */
export function parseStudyProgress(json: string): StudyProgressParse {
  const empty = { status: {}, notes: {} };
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    return { progress: empty, errors: ["Il file non è un JSON valido."] };
  }
  if (!isRecord(data)) return { progress: empty, errors: ["Formato non valido: serve { status, notes }."] };

  const errors: string[] = [];
  const status: StatusMap = {};
  const notes: Record<string, string> = {};
  if (isRecord(data.status)) {
    for (const [id, v] of Object.entries(data.status)) {
      if (isStatus(v)) status[id] = v;
      else errors.push(`${id}: stato non valido (${JSON.stringify(v)}).`);
    }
  } else if (data.status !== undefined) errors.push("«status» deve essere un oggetto { argomento: stato }.");
  if (isRecord(data.notes)) {
    for (const [id, v] of Object.entries(data.notes)) {
      if (typeof v === "string") notes[id] = v;
      else errors.push(`${id}: nota non valida.`);
    }
  } else if (data.notes !== undefined) errors.push("«notes» deve essere un oggetto { argomento: nota }.");
  return { progress: { status, notes }, errors };
}

/**
 * Unisce i progressi importati: per ogni argomento vince il valore importato
 * (stato e nota separatamente), il resto si conserva. Gli argomenti che non
 * esistono nella mappa del corso si ignorano.
 */
export async function applyStudyProgress(
  database: PokerDB,
  progress: StudyProgress,
): Promise<{ topics: number; ignored: string[] }> {
  const ids = [...new Set([...Object.keys(progress.status), ...Object.keys(progress.notes)])];
  const ignored = ids.filter((id) => !TOPIC_IDS.has(id));
  const known = ids.filter((id) => TOPIC_IDS.has(id));
  await database.transaction("rw", database.study, async () => {
    for (const topicId of known) {
      const current = await database.study.get(topicId);
      const row: StudyRow = { ...current, topicId, status: progress.status[topicId] ?? current?.status ?? "todo" };
      const note = progress.notes[topicId];
      if (note !== undefined) row.note = note;
      await database.study.put(row);
    }
  });
  return { topics: known.length, ignored };
}

/** Salva lo stato di alcuni argomenti («Segna come»), conservando le note. */
export async function saveStudyStatus(database: PokerDB, patch: StatusMap): Promise<void> {
  await database.transaction("rw", database.study, async () => {
    for (const [topicId, status] of Object.entries(patch)) {
      const current = await database.study.get(topicId);
      await database.study.put({ ...current, topicId, status });
    }
  });
}
