import type { RakeSummary } from "../stats/rake";
import type { Cents } from "../types";
import { signClass } from "./components";
import { formatBb, formatDecimal, formatEuro, formatSigned } from "./format";
import { TERM_GLOSSARY } from "./glossary";
import { Term } from "./Term";
import { TheoryLinks } from "./TheoryLinks";

/**
 * Riquadro del Riepilogo «Rake» (SPEC §6.18): rake pagato e risultato come se
 * il rake non ci fosse. `net` e `netBb` sono il risultato reale delle stesse mani.
 */
export function RakeBox({ rake, net, netBb }: { rake: RakeSummary; net: Cents; netBb: number }) {
  if (rake.hands === 0) return <p className="muted">Nessuna mano.</p>;
  const per100 = (bb: number) => (100 * bb) / rake.hands;
  const grossBb = netBb + rake.rakeBb;
  const gross = net + rake.rake;
  return (
    <>
      <p style={{ marginTop: 0 }}>
        <Term tip={TERM_GLOSSARY.rake}>Rake</Term> pagato: <span className="num">{formatEuro(rake.rake)}</span> ·{" "}
        <span className="num">{formatBb(rake.rakeBb, false)}</span> ·{" "}
        <span className="num">{formatDecimal(per100(rake.rakeBb), 1)}</span>{" "}
        <Term tip={TERM_GLOSSARY.bb100}>bb/100</Term> in {rake.rakedPots}{" "}
        {rake.rakedPots === 1 ? "piatto vinto" : "piatti vinti"}
      </p>
      <p>
        Senza rake: <span className={`num ${signClass(gross)}`}>{formatEuro(gross, true)}</span> ·{" "}
        <span className={`num ${signClass(grossBb)}`}>{formatBb(grossBb)}</span> ·{" "}
        <span className={`num ${signClass(grossBb)}`}>{formatSigned(per100(grossBb))}</span> bb/100
      </p>
      {grossBb > 0 && netBb > 0 && (
        <p className="small">Il rake si porta via il {Math.round((100 * rake.rakeBb) / grossBb)}% di quello che avresti vinto.</p>
      )}
      {grossBb > 0 && netBb <= 0 && (
        <p className="small">Senza il rake saresti in attivo: il rake si porta via più di quello che vinci.</p>
      )}
      <p className="small muted">
        Il rake di un piatto lo paga chi lo vince: senza rake quei soldi sarebbero andati a lui. Nei piatti divisi conta
        la parte incassata. I piatti vinti prima del flop di solito non pagano rake. <TheoryLinks ids={["f-rake"]} />
      </p>
    </>
  );
}
