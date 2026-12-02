import { useMemo } from "react";
import { resultsByFishCount, resultsByOpponentLabel, type LabelOf, type TypeResult } from "../stats/opponentTypes";
import { FEW_CASES } from "../stats/reference";
import { LABEL_THEORY } from "../theory/statLinks";
import type { Hand } from "../types";
import { LABEL_COLORS, signClass } from "./components";
import { formatBb, formatSigned } from "./format";
import { TERM_GLOSSARY } from "./glossary";
import { href } from "./router";
import { Term } from "./Term";

const handsText = (n: number) => `${n} ${n === 1 ? "mano" : "mani"}`;

function ResultCells({ row }: { row: TypeResult }) {
  return (
    <>
      <td className="num">
        {row.hands}
        {row.hands < FEW_CASES && <div className="muted small">solo {handsText(row.hands)}</div>}
      </td>
      <td className={`num ${signClass(row.netBb)}`}>{formatBb(row.netBb)}</td>
      <td className={`num ${signClass(row.bbPer100)}`}>{formatSigned(row.bbPer100)}</td>
    </>
  );
}

function ResultHead({ first }: { first: string }) {
  return (
    <thead>
      <tr>
        <th>{first}</th>
        <th className="num">Mani</th>
        <th className="num">
          Risultato (<Term tip={TERM_GLOSSARY.bb}>bb</Term>)
        </th>
        <th className="num">
          <Term tip={TERM_GLOSSARY.bb100}>bb/100</Term>
        </th>
      </tr>
    </thead>
  );
}

/** Riquadro del Riepilogo «Contro chi vinci» (SPEC §6.19). */
export function OpponentTypeTables({ hands, hero, labelOf }: { hands: Hand[]; hero: string; labelOf: LabelOf }) {
  const byLabel = useMemo(() => resultsByOpponentLabel(hands, hero, labelOf), [hands, hero, labelOf]);
  const byFish = useMemo(() => resultsByFishCount(hands, hero, labelOf), [hands, hero, labelOf]);
  if (byFish.length === 0) return <p className="muted">Nessuna mano dell'hero.</p>;
  return (
    <>
      <h3>Per etichetta dell'avversario</h3>
      {byLabel.length === 0 ? (
        <p className="muted">Nessuna mano giocata contro un avversario.</p>
      ) : (
        <div className="table-wrap">
          <table aria-label="Risultato per etichetta dell'avversario">
            <ResultHead first="Avversario" />
            <tbody>
              {byLabel.map((r) => (
                <tr key={r.label ?? "-"}>
                  <td>
                    {r.label ? (
                      <>
                        <span className="label-dot" style={{ background: LABEL_COLORS[r.label] }} aria-hidden="true" />
                        <a href={href.theory(LABEL_THEORY[r.label])}>{r.label}</a>
                      </>
                    ) : (
                      <span className="muted">Senza etichetta</span>
                    )}
                  </td>
                  <ResultCells row={r} />
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="small muted">
        Mani in cui tu e almeno un avversario con quell'etichetta avete messo soldi nel piatto preflop. Nei piatti multiway
        il risultato conta per ogni etichetta presente. L'etichetta è quella di oggi: tua, di Claude o automatica.
      </p>

      <h3>Per fish al tavolo</h3>
      <div className="table-wrap">
        <table aria-label="Risultato per fish al tavolo">
          <ResultHead first="Fish e balene seduti" />
          <tbody>
            {byFish.map((r) => (
              <tr key={r.fish}>
                <td>{r.fish === 3 ? "3 o più" : r.fish === 0 ? "Nessuno" : r.fish}</td>
                <ResultCells row={r} />
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="small muted">
        Tutte le tue mani, divise per quanti avversari con etichetta Fish o Balena erano seduti. Se vinci di più con più fish
        al tavolo, sceglierli paga.
      </p>
    </>
  );
}
