import Dexie, { type Table } from "dexie";
import type { Hand, HandNote, PlayerProfile, Session } from "../types";
import type { Status } from "../theory/data";

export type SettingValue = string | number | boolean | null;

export interface Setting {
  key: string;
  value: SettingValue;
}

/** Stato di studio e nota di un argomento della mappa del corso (SPEC §15.4). */
export interface StudyRow {
  topicId: string;
  status: Status;
  note?: string;
}

export class PokerDB extends Dexie {
  hands!: Table<Hand, string>;
  sessions!: Table<Session, string>;
  profiles!: Table<PlayerProfile, string>;
  settings!: Table<Setting, string>;
  handNotes!: Table<HandNote, string>;
  study!: Table<StudyRow, string>;

  constructor(name = "poker-tracker") {
    super(name);
    this.version(1).stores({
      hands: "id, table, playedAt",
      sessions: "id, date",
      profiles: "name",
      settings: "key",
    });
    // v2: segnalibri e note sulle mani. Nessuna migrazione dei dati esistenti.
    this.version(2).stores({
      handNotes: "handId",
    });
    // v3: stato di studio degli argomenti della teoria. Nessuna migrazione.
    this.version(3).stores({
      study: "topicId",
    });
  }
}

export const HERO_KEY = "heroName";
export const SEED_KEY = "seedApplied";
/** Tema dell'interfaccia: "auto" (segue il sistema), "dark" o "light". */
export const THEME_KEY = "theme";

export async function getSetting(database: PokerDB, key: string): Promise<SettingValue | undefined> {
  return (await database.settings.get(key))?.value;
}

export async function setSetting(database: PokerDB, key: string, value: SettingValue): Promise<void> {
  await database.settings.put({ key, value });
}
