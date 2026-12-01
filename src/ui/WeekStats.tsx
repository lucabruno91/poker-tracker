import { useMemo } from "react";
import type { Hand, Session } from "../types";
import { displayStats } from "../stats/aggregate";
import { statsByWeek } from "../stats/calendar";
import { assessStat, FEW_CASES, STAT_REFERENCES, type StatKey } from "../stats/reference";
import { formatDate, formatPct, formatSigned } from "./format";
import { signClass } from "./components";

/** Statistiche della tabella settimanale, nell'ordine delle colonne. */
export const WEEK_STAT_KEYS: StatKey[] = ["vpip", "pfr", "threeBet", "steal", "cbet", "wtsd", "wsd"];

/**
 * Tabella «Per settimana» del Riepilogo (SPEC §8): statistiche dell'hero per
 * settimana ISO, dalla più recente. Non compare con meno di due settimane.
 */
export function WeekStatsTable({ sessions, handsById }: { sessions: Session[]; handsById: Map<string, Hand> }) {
  const weeks = useMemo(() => statsByWeek(sessions, handsById), [sessions, handsById]);
  if (weeks.length < 2) return null;
  return (
    <>
      <h3 style={{ marginTop: "1.25rem" }}>Per settimana</h3>
      <div className="table-wrap">
        <table aria-label="Statistiche per settimana">
          <thead>
            <tr>
              <th>Settimana</th>
              <th>Dal – al</th>
              <th className="num">Mani</th>
              <th className="num">bb/100</th>
              {WEEK_STAT_KEYS.map((k) => (
                <th key={k} className="num">{STAT_REFERENCES[k].name}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {weeks.map((w) => {
              const d = displayStats(w.counters);
              return (
                <tr key={w.id}>
                  <td className="num">{w.id}</td>
                  <td className="num">
                    {formatDate(w.start)} – {formatDate(w.end)}
                  </td>
                  <td className="num">{w.counters.hands}</td>
                  <td className={`num ${signClass(w.bbPer100 ?? 0)}`}>{formatSigned(w.bbPer100)}</td>
                  {WEEK_STAT_KEYS.map((k) => {
                    const r = d[k];
                    const a = assessStat(k, r);
                    const few = r.cases > 0 && r.cases < FEW_CASES;
                    const out = !few && (a.status === "high" || a.status === "low");
                    return (
                      <td key={k} className={`num${out ? " neg" : ""}`}>
                        {formatPct(r)}
                        {out && (
                          <>
                            <span aria-hidden="true"> {a.status === "high" ? "↑" : "↓"}</span>
                            <span className="sr-only">, {a.status === "high" ? "troppo alto" : "troppo basso"}</span>
                          </>
                        )}
                        {few && <span className="muted small"> ({r.cases})</span>}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="small muted">
        Settimane ISO, dalla più recente. In rosso, con la freccia, i valori fuori dall'ottimale; tra parentesi il numero
        di casi quando sono meno di {FEW_CASES}.
      </p>
    </>
  );
}
