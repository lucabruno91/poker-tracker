import { useMemo } from "react";
import { handQuery } from "../stats/handFilters";
import { FEW_CASES } from "../stats/reference";
import { resultsBySituation, SITUATION_LABEL } from "../stats/situations";
import type { Hand } from "../types";
import { signClass } from "./components";
import { formatBb, formatSigned } from "./format";
import { POSITION_GLOSSARY } from "./glossary";
import { href } from "./router";
import { Term } from "./Term";

const handsText = (n: number) => `${n} ${n === 1 ? "mano" : "mani"}`;

/**
 * Riquadro del Riepilogo: risultato dell'hero per situazione preflop e posizione, dal peggiore (SPEC §6.16).
 * `links` falso: il numero di mani è testo, senza link alla lista Mani.
 */
export function SituationTable({ hands, hero, links = true }: { hands: Hand[]; hero: string; links?: boolean }) {
  const rows = useMemo(() => resultsBySituation(hands, hero), [hands, hero]);
  if (rows.length === 0) return <p className="muted">Nessuna mano con un'azione preflop dell'hero.</p>;
  return (
    <>
      <div className="table-wrap">
        <table aria-label="Risultato per situazione preflop">
          <thead>
            <tr>
              <th>Situazione</th>
              <th>Posizione</th>
              <th className="num">Mani</th>
              <th className="num">Risultato</th>
              <th className="num">bb/100</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const label = SITUATION_LABEL[r.situation];
              const q = handQuery({ sort: "recent", position: r.position, situation: r.situation });
              return (
                <tr key={`${r.situation}|${r.position}`}>
                  <td>{label}</td>
                  <td>
                    <Term tip={POSITION_GLOSSARY[r.position]}>{r.position}</Term>
                  </td>
                  <td className="num">
                    {links ? (
                      <a href={href.hands(q)} aria-label={`${handsText(r.hands)}, ${label.toLowerCase()} da ${r.position}`}>
                        {r.hands}
                      </a>
                    ) : (
                      r.hands
                    )}
                    {r.hands < FEW_CASES && <div className="muted small">solo {handsText(r.hands)}</div>}
                  </td>
                  <td className={`num ${signClass(r.netBb)}`}>{formatBb(r.netBb)}</td>
                  <td className={`num ${signClass(r.bbPer100)}`}>{formatSigned(r.bbPer100)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="small muted">
        La situazione è quella della tua prima azione preflop: piatto non aperto (prima di te solo fold), dopo uno o più
        limp, contro un rilancio, contro una 3-bet o più. Conta il risultato di tutta la mano. I walk del BB non ci sono.
      </p>
    </>
  );
}
