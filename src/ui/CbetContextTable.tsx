import { useMemo } from "react";
import { ratio, type Ratio } from "../stats/aggregate";
import { handQuery } from "../stats/handFilters";
import {
  cbetByContext,
  FLOP_POSITION_LABEL,
  oopCbetNotLower,
  POT_TYPE_LABEL,
} from "../stats/potTypes";
import { FEW_CASES } from "../stats/reference";
import type { Hand } from "../types";
import { formatPct } from "./format";
import { STAT_GLOSSARY } from "./glossary";
import { href } from "./router";
import { Term } from "./Term";
import { TheoryLinks } from "./TheoryLinks";

/** Percentuale con i casi tra parentesi quando sono pochi. */
function PctCell({ r }: { r: Ratio }) {
  return (
    <td className="num">
      {formatPct(r)}
      {r.value !== null && r.cases < FEW_CASES && <span className="muted small"> ({r.cases})</span>}
    </td>
  );
}

/**
 * Riquadro del Riepilogo «C-bet per tipo di piatto» (SPEC §6.20).
 * `links` falso: i flop visti sono testo, senza link alla lista Mani.
 */
export function CbetContextTable({ hands, hero, links = true }: { hands: Hand[]; hero: string; links?: boolean }) {
  const rows = useMemo(() => cbetByContext(hands, hero), [hands, hero]);
  const flagged = oopCbetNotLower(rows, FEW_CASES);
  if (rows.every((r) => r.counters.flops === 0)) return <p className="muted">Nessun flop visto in un piatto rilanciato.</p>;
  return (
    <>
      <div className="table-wrap">
        <table aria-label="C-bet per tipo di piatto e posizione">
          <thead>
            <tr>
              <th>Piatto</th>
              <th>Al flop</th>
              <th className="num">Flop visti</th>
              <th className="num">
                <Term tip={STAT_GLOSSARY.cbet}>C-bet</Term>
              </th>
              <th className="num">
                <Term tip={STAT_GLOSSARY.cbetTurn}>C-bet turn</Term>
              </th>
              <th className="num">
                <Term tip={STAT_GLOSSARY.foldCbet}>Fold c-bet</Term>
              </th>
              <th className="num">
                <Term tip={STAT_GLOSSARY.raiseCbet}>Raise c-bet</Term>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ pot, position, counters: c }) => {
              const q = handQuery({ sort: "recent", pot, flopPos: position });
              const what = `${POT_TYPE_LABEL[pot].toLowerCase()}, ${FLOP_POSITION_LABEL[position].toLowerCase()}`;
              const warn = position === "oop" && flagged.includes(pot);
              return (
                <tr key={`${pot}|${position}`}>
                  <td>{POT_TYPE_LABEL[pot]}</td>
                  <td>{FLOP_POSITION_LABEL[position]}</td>
                  <td className="num">
                    {c.flops > 0 && links ? <a href={href.hands(q)} aria-label={`${c.flops} flop visti, ${what}`}>{c.flops}</a> : c.flops}
                  </td>
                  <td className={`num ${warn ? "neg" : ""}`}>
                    {formatPct(ratio(c.cbet, c.cbetOpp))}
                    {c.cbetOpp > 0 && c.cbetOpp < FEW_CASES && <span className="muted small"> ({c.cbetOpp})</span>}
                    {warn && <div className="small">non più bassa che in posizione</div>}
                  </td>
                  <PctCell r={ratio(c.cbetTurn, c.cbetTurnOpp)} />
                  <PctCell r={ratio(c.foldCbet, c.foldCbetOpp)} />
                  <PctCell r={ratio(c.raiseCbet, c.foldCbetOpp)} />
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="small muted">
        «In posizione»: parli per ultimo dopo il flop tra chi l'ha visto. Le stesse statistiche del riquadro «Le tue
        statistiche», divise per tipo di piatto: un rilancio preflop, 3-bet, 4-bet o più. Fuori posizione la c-bet dovrebbe
        essere più bassa che in posizione: se non lo è, punti troppo spesso senza il vantaggio di parlare per ultimo. Tra
        parentesi i casi, quando sono meno di {FEW_CASES}. I flop visti aprono le mani.{" "}
        <TheoryLinks ids={["hud-cbet", "post-cb-ip", "post-cb-3bet-oop"]} />
      </p>
    </>
  );
}
