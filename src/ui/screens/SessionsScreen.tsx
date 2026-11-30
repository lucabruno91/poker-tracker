import { useLiveQuery } from "dexie-react-hooks";
import { useMemo } from "react";
import { groupEvenings } from "../../stats/evenings";
import { addMonths, byDay, byWeek, monthGrid, type DayResult } from "../../stats/calendar";
import type { Hand, Session } from "../../types";
import { Bb, Money, signClass } from "../components";
import { formatBb, formatDate, formatEuro, formatSigned } from "../format";
import { href, replaceQuery } from "../router";
import { db, useFilter, type AppData } from "../data";
import { FilterBar } from "../FilterBar";

type View = "tables" | "evenings" | "calendar";
const VIEW_KEY = "sessionsView";

export function SessionsScreen({ data, query }: { data: AppData; query: string }) {
  const filterState = useFilter(data);
  const savedView = useLiveQuery(async () => (await db.settings.get(VIEW_KEY))?.value ?? null, []);
  const view: View = savedView === "evenings" || savedView === "calendar" ? savedView : "tables";
  const setView = (v: View) => void db.settings.put({ key: VIEW_KEY, value: v });

  const sessions = filterState.sessions;
  const evenings = useMemo(
    () => (view === "evenings" ? groupEvenings(sessions, data.handsById).reverse() : []),
    [view, sessions, data.handsById],
  );
  const byId = useMemo(() => new Map(sessions.map((s) => [s.id, s])), [sessions]);

  return (
    <>
      <h1>Sessioni</h1>
      {data.sessions.length > 0 && (
        <>
          <FilterBar data={data} state={filterState} />
          <div className="row" role="group" aria-label="Raggruppamento" style={{ marginBottom: "1rem" }}>
            <button type="button" aria-pressed={view === "tables"} className={view === "tables" ? "primary" : ""} onClick={() => setView("tables")}>
              Per tavolo
            </button>
            <button type="button" aria-pressed={view === "evenings"} className={view === "evenings" ? "primary" : ""} onClick={() => setView("evenings")}>
              Per serata
            </button>
            <button type="button" aria-pressed={view === "calendar"} className={view === "calendar" ? "primary" : ""} onClick={() => setView("calendar")}>
              Calendario
            </button>
          </div>
        </>
      )}
      {data.sessions.length === 0 ? (
        <p>
          Nessuna sessione. <a href={href.import()}>Importa le hand history</a>.
        </p>
      ) : sessions.length === 0 ? (
        <p className="muted">Nessuna sessione corrisponde al filtro.</p>
      ) : view === "calendar" ? (
        <SessionCalendar sessions={sessions} data={data} query={query} today={filterState.today} />
      ) : view === "tables" ? (
        <div className="card">
          <SessionTable sessions={[...sessions].reverse()} handsById={data.handsById} />
        </div>
      ) : (
        <>
          {evenings.map((e) => (
            <details key={e.id} className="card evening">
              <summary>
                <span className="evening-date num">{formatDate(e.date)}</span>
                <span className="muted small num">
                  {e.start.slice(11, 16)}–{e.end.slice(11, 16)}
                  {e.end.slice(0, 10) !== e.date ? " (+1)" : ""}
                </span>
                <span className="small">
                  {e.sessionIds.length} {e.sessionIds.length === 1 ? "tavolo" : "tavoli"} · {e.hands} mani
                </span>
                <span className="spacer" />
                <span className={`num ${signClass(e.netBb)}`}>{formatBb(e.netBb)}</span>
                <span className="num">
                  <Money cents={e.net} />
                </span>
                {e.rebuys > 0 && <span className="small muted">ricariche {formatEuro(e.rebuys)}</span>}
              </summary>
              <SessionTable
                sessions={e.sessionIds.map((id) => byId.get(id)).filter((s): s is Session => s !== undefined)}
                handsById={data.handsById}
              />
            </details>
          ))}
          <p className="small muted">
            Una serata raggruppa le sessioni giocate insieme: tavoli sovrapposti o iniziati entro un'ora dalla fine
            dei precedenti, anche dopo mezzanotte.
          </p>
        </>
      )}
    </>
  );
}

function SessionTable({ sessions, handsById }: { sessions: Session[]; handsById: Map<string, Hand> }) {
  const bbOf = (ids: string[]) => handsById.get(ids[0] ?? "")?.bb ?? 2;
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Data</th>
            <th>Tavolo</th>
            <th className="num">Mani</th>
            <th className="num">Risultato</th>
            <th className="num">€</th>
            <th className="num">Ricariche</th>
          </tr>
        </thead>
        <tbody>
          {sessions.map((s) => (
            <tr key={s.id}>
              <td className="num">{formatDate(s.date)}</td>
              <td>
                <a href={href.session(s.id)}>{s.table}</a>
                {s.issues && (
                  <span className="neg small" title={s.issues.join("\n")}>
                    {" "}
                    ⚠ <span className="sr-only">incoerenze negli stack</span>
                  </span>
                )}
              </td>
              <td className="num">{s.hero.hands}</td>
              <td className="num">
                <Bb cents={s.net} bb={bbOf(s.handIds)} />
              </td>
              <td className="num">
                <Money cents={s.net} />
              </td>
              <td className="num">{s.rebuys > 0 ? formatEuro(s.rebuys) : "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const MONTHS = [
  "Gennaio", "Febbraio", "Marzo", "Aprile", "Maggio", "Giugno",
  "Luglio", "Agosto", "Settembre", "Ottobre", "Novembre", "Dicembre",
];
const WEEKDAYS = ["Lun", "Mar", "Mer", "Gio", "Ven", "Sab", "Dom"];
const isMonth = (x: string | null): x is string => x !== null && /^\d{4}-(0[1-9]|1[0-2])$/.test(x);
const isDay = (x: string | null): x is string => x !== null && /^\d{4}-\d{2}-\d{2}$/.test(x);

/** Indirizzo del calendario: mese mostrato e giorno selezionato. */
function calendarQuery(month: string, day: string | null): string {
  const p = new URLSearchParams({ mese: month });
  if (day) p.set("giorno", day);
  return p.toString();
}

/**
 * Vista «Calendario» (SPEC §6.14): griglia del mese con i giorni colorati per
 * risultato, sessioni del giorno scelto e tabella per settimana ISO. Mese e
 * giorno stanno nell'URL, così tornando da una sessione la vista si ricostruisce.
 */
export function SessionCalendar({ sessions, data, query, today }: {
  sessions: Session[]; data: Pick<AppData, "handsById">; query: string; today: string;
}) {
  const days = useMemo(() => byDay(sessions, data.handsById), [sessions, data.handsById]);
  const weeks = useMemo(() => byWeek(days).reverse(), [days]);
  const dayMap = useMemo(() => new Map(days.map((d) => [d.date, d])), [days]);
  const byId = useMemo(() => new Map(sessions.map((s) => [s.id, s])), [sessions]);

  const params = new URLSearchParams(query);
  const rawDay = params.get("giorno");
  const selected = isDay(rawDay) ? rawDay : null;
  const rawMonth = params.get("mese");
  const month = isMonth(rawMonth) ? rawMonth : (selected ?? days[days.length - 1]?.date ?? today).slice(0, 7);
  const go = (m: string, d: string | null) => replaceQuery("#/sessioni", calendarQuery(m, d));

  const monthName = `${MONTHS[Number(month.slice(5, 7)) - 1]} ${month.slice(0, 4)}`;
  const inMonth = days.filter((d) => d.date.startsWith(month));
  const monthBb = inMonth.reduce((sum, d) => sum + d.netBb, 0);
  const selectedDay = selected ? dayMap.get(selected) : undefined;

  return (
    <>
      <div className="card">
        <div className="row cal-head">
          <button type="button" onClick={() => go(addMonths(month, -1), null)} aria-label="Mese precedente" title="Mese precedente">
            ‹
          </button>
          <h2 className="cal-title" aria-live="polite">{monthName}</h2>
          <button type="button" onClick={() => go(addMonths(month, 1), null)} aria-label="Mese successivo" title="Mese successivo">
            ›
          </button>
          <span className="spacer" />
          {inMonth.length > 0 && (
            <span className="small">
              {inMonth.length} {inMonth.length === 1 ? "giorno" : "giorni"} ·{" "}
              <span className={`num ${signClass(monthBb)}`}>{formatBb(monthBb)}</span>
            </span>
          )}
        </div>
        <table className="cal-grid" aria-label={monthName}>
          <thead>
            <tr>
              {WEEKDAYS.map((w) => (
                <th key={w} scope="col">{w}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {monthGrid(month).map((row, i) => (
              <tr key={i}>
                {row.map((date, j) => (
                  <td key={j}>
                    {date !== null && (
                      <CalendarDay
                        date={date}
                        day={dayMap.get(date)}
                        selected={date === selected}
                        today={date === today}
                        onClick={() => go(month, date === selected ? null : date)}
                      />
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="small muted" style={{ margin: "0.5rem 0 0" }}>
          Clic su un giorno giocato per vederne le sessioni.
        </p>
      </div>

      {selected && (
        <div className="card">
          <div className="row" style={{ marginBottom: "0.5rem" }}>
            <h3 style={{ margin: 0 }}>Sessioni del {formatDate(selected)}</h3>
            {selectedDay && (
              <span className={`num ${signClass(selectedDay.netBb)}`}>{formatBb(selectedDay.netBb)}</span>
            )}
            <span className="spacer" />
            <button type="button" onClick={() => go(month, null)}>
              Togli il giorno
            </button>
          </div>
          {selectedDay ? (
            <SessionTable
              sessions={selectedDay.sessionIds.map((id) => byId.get(id)).filter((s): s is Session => s !== undefined)}
              handsById={data.handsById}
            />
          ) : (
            <p className="muted small">Nessuna sessione in questo giorno con i filtri attuali.</p>
          )}
        </div>
      )}

      <h2>Per settimana</h2>
      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Settimana</th>
                <th>Dal – al</th>
                <th className="num">Giorni</th>
                <th className="num">Mani</th>
                <th className="num">Risultato</th>
                <th className="num">€</th>
                <th className="num">bb/100</th>
              </tr>
            </thead>
            <tbody>
              {weeks.map((w) => (
                <tr key={w.id} className={selected && selected >= w.start && selected <= w.end ? "cal-week-sel" : undefined}>
                  <td className="num">{w.id}</td>
                  <td className="num">
                    {formatDate(w.start)} – {formatDate(w.end)}
                  </td>
                  <td className="num">{w.days}</td>
                  <td className="num">{w.hands}</td>
                  <td className={`num ${signClass(w.netBb)}`}>{formatBb(w.netBb)}</td>
                  <td className="num">
                    <Money cents={w.net} />
                  </td>
                  <td className={`num ${signClass(w.bbPer100 ?? 0)}`}>{formatSigned(w.bbPer100)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <p className="small muted">
        Settimane ISO, da lunedì a domenica (la settimana 1 è quella con il primo giovedì dell'anno). Il giorno di una
        sessione è la data delle sue mani: una serata oltre la mezzanotte cade su due giorni.
      </p>
    </>
  );
}

function CalendarDay({ date, day, selected, today, onClick }: {
  date: string; day: DayResult | undefined; selected: boolean; today: boolean; onClick: () => void;
}) {
  const n = Number(date.slice(8, 10));
  const todayCls = today ? " today" : "";
  if (!day) {
    return <span className={`cal-day${todayCls}`}>{n}</span>;
  }
  const tone = day.netBb > 0 ? "win" : day.netBb < 0 ? "loss" : "even";
  const count = day.sessionIds.length;
  const sessionsText = `${count} ${count === 1 ? "sessione" : "sessioni"}`;
  return (
    <button
      type="button"
      className={`cal-day played ${tone}${todayCls}`}
      aria-pressed={selected}
      aria-label={`${formatDate(date)}: ${formatBb(day.netBb)}, ${sessionsText}, ${day.hands} mani`}
      title={`${formatBb(day.netBb)} · ${formatEuro(day.net, true)} · ${sessionsText} · ${day.hands} mani`}
      onClick={onClick}
    >
      <span className="cal-num">{n}</span>
      <span className="cal-bb num">{formatBb(day.netBb).replace(" bb", "")}</span>
    </button>
  );
}
