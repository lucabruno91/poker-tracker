import type { Cents, Counters, Hand, Session } from "../types";
import { addInto, emptyCounters } from "./aggregate";
import { addDays } from "./filters";

/**
 * Calendario delle sessioni (SPEC §6.14). Le date sono stringhe "YYYY-MM-DD"
 * nell'ora locale del sito, come `Session.date`: i calcoli si fanno in UTC
 * solo come aritmetica sui giorni, così il fuso del browser non conta.
 */

export interface DayResult {
  /** "2026-11-24". */
  date: string;
  /** Sessioni del giorno, nell'ordine in ingresso. */
  sessionIds: string[];
  /** Mani dell'hero. */
  hands: number;
  net: Cents;
  /** Risultato in bb, somma delle sessioni (ognuna con il suo bb). */
  netBb: number;
}

export interface WeekResult {
  /** Settimana ISO, "2026-W48". */
  id: string;
  /** Anno ISO (può differire dall'anno civile a cavallo di capodanno). */
  year: number;
  week: number;
  /** Lunedì e domenica della settimana. */
  start: string;
  end: string;
  /** Giorni giocati. */
  days: number;
  hands: number;
  net: Cents;
  netBb: number;
  /** null senza mani. */
  bbPer100: number | null;
}

const utc = (date: string) => new Date(`${date}T00:00:00Z`);
const pad = (n: number, len = 2) => String(n).padStart(len, "0");

/** Giorno della settimana con lunedì = 0 … domenica = 6. */
export function weekday(date: string): number {
  return (utc(date).getUTCDay() + 6) % 7;
}

/** Settimana ISO 8601 di una data: la settimana 1 è quella con il primo giovedì dell'anno. */
export function isoWeek(date: string): { year: number; week: number; id: string } {
  const thursday = utc(addDays(date, 3 - weekday(date)));
  const year = thursday.getUTCFullYear();
  const jan1 = Date.UTC(year, 0, 1);
  const week = 1 + Math.floor((thursday.getTime() - jan1) / (7 * 86_400_000));
  return { year, week, id: `${year}-W${pad(week)}` };
}

/** Risultati per giorno, dal più vecchio. Funzione pura. */
export function byDay(sessions: Session[], handsById: Map<string, Hand>): DayResult[] {
  const days = new Map<string, DayResult>();
  for (const s of sessions) {
    let d = days.get(s.date);
    if (!d) {
      d = { date: s.date, sessionIds: [], hands: 0, net: 0, netBb: 0 };
      days.set(s.date, d);
    }
    const bb = handsById.get(s.handIds[0] ?? "")?.bb ?? 2;
    d.sessionIds.push(s.id);
    d.hands += s.hero.hands;
    d.net += s.net;
    d.netBb += s.net / bb;
  }
  return [...days.values()].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

/** Risultati per settimana ISO, dalla più vecchia; solo le settimane giocate. Funzione pura. */
export function byWeek(days: DayResult[]): WeekResult[] {
  const weeks = new Map<string, WeekResult>();
  for (const d of days) {
    const { year, week, id } = isoWeek(d.date);
    let w = weeks.get(id);
    if (!w) {
      const start = addDays(d.date, -weekday(d.date));
      w = { id, year, week, start, end: addDays(start, 6), days: 0, hands: 0, net: 0, netBb: 0, bbPer100: null };
      weeks.set(id, w);
    }
    w.days += 1;
    w.hands += d.hands;
    w.net += d.net;
    w.netBb += d.netBb;
  }
  for (const w of weeks.values()) w.bbPer100 = w.hands > 0 ? (100 * w.netBb) / w.hands : null;
  return [...weeks.values()].sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : 0));
}

export interface WeekStats {
  /** Settimana ISO, "2026-W48". */
  id: string;
  /** Lunedì e domenica della settimana. */
  start: string;
  end: string;
  /** Somma dei contatori dell'hero delle sessioni della settimana. */
  counters: Counters;
  netBb: number;
  /** null senza mani. */
  bbPer100: number | null;
}

/**
 * Statistiche dell'hero per settimana ISO, dalla più recente (SPEC §8, Riepilogo).
 * Somma i contatori salvati nelle sessioni: non rilegge le mani. Funzione pura.
 */
export function statsByWeek(sessions: Session[], handsById: Map<string, Hand>): WeekStats[] {
  const weeks = new Map<string, WeekStats>();
  for (const s of sessions) {
    const { id } = isoWeek(s.date);
    let w = weeks.get(id);
    if (!w) {
      const start = addDays(s.date, -weekday(s.date));
      w = { id, start, end: addDays(start, 6), counters: emptyCounters(), netBb: 0, bbPer100: null };
      weeks.set(id, w);
    }
    const bb = handsById.get(s.handIds[0] ?? "")?.bb ?? 2;
    addInto(w.counters, s.hero);
    w.netBb += s.net / bb;
  }
  for (const w of weeks.values()) w.bbPer100 = w.counters.hands > 0 ? (100 * w.netBb) / w.counters.hands : null;
  return [...weeks.values()].sort((a, b) => (a.start < b.start ? 1 : a.start > b.start ? -1 : 0));
}

/** Sposta un mese "YYYY-MM" di `delta` mesi. */
export function addMonths(month: string, delta: number): string {
  const [y, m] = month.split("-").map(Number);
  const total = (y ?? 0) * 12 + ((m ?? 1) - 1) + delta;
  return `${pad(Math.floor(total / 12), 4)}-${pad((total % 12) + 1)}`;
}

/**
 * Griglia del mese "YYYY-MM": righe da lunedì a domenica, con null nelle
 * caselle fuori dal mese.
 */
export function monthGrid(month: string): (string | null)[][] {
  const first = `${month}-01`;
  const next = `${addMonths(month, 1)}-01`;
  const cells: (string | null)[] = Array<null>(weekday(first)).fill(null);
  for (let d = first; d < next; d = addDays(d, 1)) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);
  const rows: (string | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));
  return rows;
}
