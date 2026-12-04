import { useMemo } from "react";
import { preflopQuery } from "../preflop/url";
import { handQuery, type PreflopFilter } from "../stats/handFilters";
import {
  decisionsByWeek,
  OUTCOME_LABEL,
  preflopDecisions,
  SPOT_KIND_LABEL,
  summarizeDecisions,
  type DecisionOutcome,
  type DecisionSummaryRow,
} from "../stats/preflopDecisions";
import type { Hand } from "../types";
import { POSITION_GLOSSARY } from "./glossary";
import { formatDate } from "./format";
import { href } from "./router";
import { Term } from "./Term";
import { spotTheory } from "../theory/statLinks";
import { TheoryLinks } from "./TheoryLinks";

/** Quota in % intera: «12%». */
const share = (n: number, of: number) => `${Math.round((100 * n) / of)}%`;

const OUTCOME_CLASS: Record<DecisionOutcome, string> = { inline: "pos", mixed: "", deviation: "neg" };

/** Conteggio che apre la lista Mani con quelle decisioni; lo zero, e tutto senza `links`, resta testo. */
function CountLink(props: { n: number; row: DecisionSummaryRow; preflop: PreflopFilter; label: string; links: boolean }) {
  const { n, row, preflop, label, links } = props;
  if (n === 0) return <span className="muted">0</span>;
  if (!links) return <>{n}</>;
  const q = handQuery({ sort: "recent", position: row.position, spot: row.kind, preflop });
  return (
    <a href={href.hands(q)} aria-label={`${label}: ${n}, ${SPOT_KIND_LABEL[row.kind].toLowerCase()} da ${row.position}`}>
      {n}
    </a>
  );
}

/**
 * Riquadro del Riepilogo: decisioni preflop dell'hero contro le tabelle da solver (SPEC §6.15).
 * `links` falso: i conteggi sono testo, senza link alla lista Mani.
 */
export function PreflopSolverTable({ hands, hero, links = true }: { hands: Hand[]; hero: string; links?: boolean }) {
  const rows = useMemo(() => summarizeDecisions(hands, hero), [hands, hero]);
  if (rows.length === 0) return <p className="muted">Nessuna decisione in uno spot con tabella da solver.</p>;
  const total = rows.reduce(
    (a, r) => ({ hands: a.hands + r.hands, inline: a.inline + r.inline, mixed: a.mixed + r.mixed, deviation: a.deviation + r.deviation }),
    { hands: 0, inline: 0, mixed: 0, deviation: 0 },
  );

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Spot</th>
            <th>Posizione</th>
            <th className="num">Decisioni</th>
            <th className="num">In linea</th>
            <th className="num">Miste</th>
            <th className="num">Deviazioni</th>
            <th>Teoria</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={`${r.kind}|${r.position}`}>
              <td>{SPOT_KIND_LABEL[r.kind]}</td>
              <td>
                <Term tip={POSITION_GLOSSARY[r.position]}>{r.position}</Term>
              </td>
              <td className="num">
                <CountLink links={links} n={r.hands} row={r} preflop="solver" label="Decisioni" />
              </td>
              <td className="num">
                <CountLink links={links} n={r.inline} row={r} preflop="inline" label="In linea" />
              </td>
              <td className="num">
                <CountLink links={links} n={r.mixed} row={r} preflop="mixed" label="Miste" />
              </td>
              <td className="num">
                <CountLink links={links} n={r.deviation} row={r} preflop="deviation" label="Deviazioni" />
                <span className="muted small"> ({share(r.deviation, r.hands)})</span>
              </td>
              <td className="small">
                <TheoryLinks ids={spotTheory(r)} prefix="Voci" />
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row" colSpan={2}>
              Totale
            </th>
            <td className="num">{total.hands}</td>
            <td className="num">{total.inline}</td>
            <td className="num">{total.mixed}</td>
            <td className="num">
              {total.deviation} <span className="muted small">({share(total.deviation, total.hands)})</span>
            </td>
            <td />
          </tr>
        </tfoot>
      </table>
      <DecisionWeeks hands={hands} hero={hero} />
    </div>
  );
}

/** Deviazioni e miste per settimana ISO, per vedere l'andamento (SPEC §6.15). Solo con almeno due settimane. */
function DecisionWeeks({ hands, hero }: { hands: Hand[]; hero: string }) {
  const weeks = useMemo(() => decisionsByWeek(hands, hero), [hands, hero]);
  if (weeks.length < 2) return null;
  return (
    <>
      <h3 style={{ marginTop: "1.25rem" }}>Per settimana</h3>
      <table aria-label="Decisioni preflop per settimana">
        <thead>
          <tr>
            <th>Settimana</th>
            <th>Dal – al</th>
            <th className="num">Decisioni</th>
            <th className="num">Deviazioni</th>
            <th className="num">Miste</th>
          </tr>
        </thead>
        <tbody>
          {weeks.map((w) => (
            <tr key={w.id}>
              <td className="num">{w.id}</td>
              <td>
                {formatDate(w.start)} – {formatDate(w.end)}
              </td>
              <td className="num">{w.decisions}</td>
              <td className="num">
                {w.deviation} <span className="muted small">({share(w.deviation, w.decisions)})</span>
              </td>
              <td className="num">
                {w.mixed} <span className="muted small">({share(w.mixed, w.decisions)})</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

/** Righe della schermata Mano: cosa dice la tabella e cosa hai fatto, con il link alla griglia. */
export function PreflopDecisionLines({ hand, hero }: { hand: Hand; hero: string }) {
  const decisions = useMemo(() => preflopDecisions(hand, hero), [hand, hero]);
  if (decisions.length === 0) return null;
  return (
    <div className="card preflop-decisions">
      {decisions.map((d) => (
        <p key={d.spot.actionIndex} className="small" style={{ margin: "0.15rem 0" }}>
          Tabella ({d.spot.label}): {d.chartLabel.toLowerCase()} · tu: {d.actionLabel} →{" "}
          <strong className={OUTCOME_CLASS[d.outcome]}>{OUTCOME_LABEL[d.outcome]}</strong>{" "}
          <a href={href.preflop(preflopQuery({ mode: d.spot.mode, scenario: d.spot.key, hand: d.hand }))}>
            Vedi la griglia
          </a>
          {spotTheory(d.spot).length > 0 && (
            <>
              {" · "}
              <TheoryLinks ids={spotTheory(d.spot)} prefix="Teoria" />
            </>
          )}
        </p>
      ))}
    </div>
  );
}
