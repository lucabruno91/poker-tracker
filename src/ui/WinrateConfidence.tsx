import { useMemo } from "react";
import {
  handResults,
  handsForMargin,
  MIN_HANDS_FOR_CONFIDENCE,
  winrateConfidence,
} from "../stats/variance";
import { signClass } from "./components";
import { formatDecimal, formatSigned } from "./format";
import { TERM_GLOSSARY } from "./glossary";
import { Term } from "./Term";

/** Margine dell'intervallo per cui si stimano le mani necessarie (±bb/100). */
export const TARGET_MARGIN = 5;

/** Numero intero con il punto delle migliaia: 124468 → "124.468". */
export function formatInt(n: number): string {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

/** Arrotonda a due cifre significative, per i numeri «circa»: 124468 → 120000. */
export function roughly(n: number): number {
  if (n < 100) return Math.ceil(n);
  const p = 10 ** (Math.floor(Math.log10(n)) - 1);
  return Math.round(n / p) * p;
}

/** Barra dell'intervallo al 95%, con lo zero e il valore stimato. */
function IntervalBar({ low, high, value }: { low: number; high: number; value: number }) {
  const min = Math.min(low, 0);
  const max = Math.max(high, 0);
  const span = max - min || 1;
  const pct = (x: number) => `${(100 * (x - min)) / span}%`;
  return (
    <div className="ci-bar" aria-hidden="true">
      <div className="ci-range" style={{ left: pct(low), width: `${(100 * (high - low)) / span}%` }} />
      <div className="ci-zero" style={{ left: pct(0) }} />
      <div className={`ci-value ${signClass(value)}`} style={{ left: pct(value) }} />
    </div>
  );
}

/** Riquadro del Riepilogo «Quanto è affidabile il bb/100» (SPEC §6.17). */
export function WinrateConfidenceBox({ cumulative }: { cumulative: number[] }) {
  const ci = useMemo(() => winrateConfidence(handResults(cumulative)), [cumulative]);
  if (!ci || ci.hands < MIN_HANDS_FOR_CONFIDENCE) {
    return (
      <p className="muted">
        Servono almeno {MIN_HANDS_FOR_CONFIDENCE} mani per stimare la varianza (ora {cumulative.length}).
      </p>
    );
  }
  const needed = handsForMargin(ci.sd100, TARGET_MARGIN);
  const pct = Math.round(ci.pPositive * 100);
  return (
    <>
      <p style={{ marginTop: 0 }}>
        <Term tip={TERM_GLOSSARY.bb100}>bb/100</Term>{" "}
        <strong className={`num ${signClass(ci.bb100)}`}>{formatSigned(ci.bb100)}</strong> ·{" "}
        <Term tip={TERM_GLOSSARY.ci95}>intervallo al 95%</Term>: da{" "}
        <span className={`num ${signClass(ci.low)}`}>{formatSigned(ci.low)}</span> a{" "}
        <span className={`num ${signClass(ci.high)}`}>{formatSigned(ci.high)}</span>
      </p>
      <IntervalBar low={ci.low} high={ci.high} value={ci.bb100} />
      <ul className="small ci-facts">
        <li>
          <Term tip={TERM_GLOSSARY.sd100}>Deviazione standard</Term>:{" "}
          <span className="num">{formatDecimal(ci.sd100, 1)}</span> bb/100
        </li>
        <li>
          Probabilità che tu sia un giocatore vincente: <span className="num">{pct}%</span>
        </li>
        <li>
          Per un intervallo di ±{TARGET_MARGIN} bb/100 servono circa{" "}
          <span className="num">{formatInt(roughly(needed))}</span> mani (ne hai{" "}
          <span className="num">{formatInt(ci.hands)}</span>)
        </li>
      </ul>
      <p className="small muted">
        La deviazione standard misura quanto oscillano i risultati da una mano all'altra: nel cash 6-max di solito sta tra 80
        e 120 bb/100. L'intervallo dice dove sta, con il 95% di probabilità, il tuo vero win rate: si stringe con la radice
        delle mani, quindi per dimezzarlo ne servono quattro volte tante. Finché contiene lo zero, il risultato non dice
        ancora se stai vincendo o perdendo.
      </p>
    </>
  );
}
