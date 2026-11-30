/**
 * Logica del modulo teoria (SPEC §15.3): collegamenti tra voci e argomenti,
 * stato complessivo di una voce, ricerca. Funzioni pure, senza React né DOM.
 */
import { MAP, type Area, type Status, type TheoryEntry, type Topic } from "./data";

export type { Area, Status, TheoryEntry, Topic } from "./data";

/** Stato salvato per argomento; un argomento assente vale «todo». */
export type StatusMap = Record<string, Status>;

export interface EntryInfo {
  /** Macroarea della voce (quella del primo argomento che la cita). */
  area: Area;
  /** Argomenti che citano la voce, nell'ordine della mappa. */
  topics: Topic[];
}

/** Per ogni voce, la macroarea e gli argomenti che la citano. */
export function entryInfo(map: Area[]): Record<string, EntryInfo> {
  const info: Record<string, EntryInfo> = {};
  for (const area of map) {
    for (const m of area.modules) {
      for (const t of m.topics) {
        for (const e of t.entries ?? []) (info[e] ??= { area, topics: [] }).topics.push(t);
      }
    }
  }
  return info;
}

const INFO = entryInfo(MAP);

/** id degli argomenti collegati alla voce (nella mappa del corso). */
export function linkedTopics(entryId: string): string[] {
  return (INFO[entryId]?.topics ?? []).map((t) => t.id);
}

/** «clear» se tutti gli argomenti collegati sono chiari, «studying» se almeno uno non è «da fare», altrimenti «todo». */
export function overallStatus(entryId: string, status: StatusMap): Status {
  const sts = linkedTopics(entryId).map((id) => status[id] ?? "todo");
  if (sts.length && sts.every((s) => s === "clear")) return "clear";
  return sts.some((s) => s !== "todo") ? "studying" : "todo";
}

/** «Segna come»: lo stesso stato per tutti gli argomenti collegati alla voce, da unire allo stato salvato. */
export function setEntryStatus(entryId: string, value: Status): StatusMap {
  return Object.fromEntries(linkedTopics(entryId).map((id) => [id, value]));
}

/** Ricerca senza distinzione di maiuscole su titolo, paragrafi ed esempio; una ricerca vuota trova tutto. */
export function matches(entry: TheoryEntry, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return [entry.title, ...entry.body, entry.esempio ?? ""].some((text) => text.toLowerCase().includes(needle));
}

/** Macroaree con argomenti che non hanno ancora voci collegate («In preparazione»). */
export function comingSoon(map: Area[]): { area: Area; topics: Topic[] }[] {
  return map
    .map((area) => ({ area, topics: area.modules.flatMap((m) => m.topics).filter((t) => !t.entries?.length) }))
    .filter((x) => x.topics.length > 0);
}
