import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  ALL_HANDS,
  CAT_COLOR,
  catLabel,
  catOfHand,
  cellBackground,
  chartFor,
  fmtPct,
  pctOfSet,
  scenarioKeys,
  scenarioLabel,
  type Chart,
  type Hand,
  type Mode,
} from "./charts";
import { FACING_OPENERS, MODES, MODE_NOTE } from "./data";
import styles from "./PreflopView.module.css";
import { DEFAULT_SCENARIO, type PreflopState } from "./url";

/** Unisce le classi, saltando quelle assenti. */
const cx = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(" ");

/** Campione della legenda per le mani miste: le stesse tinte del riempimento delle celle. */
function mixedSwatch(chart: Chart): string {
  const red = CAT_COLOR.R;
  if (chart.second) {
    const mid = CAT_COLOR[chart.second];
    return `linear-gradient(to right, ${red} 40%, ${mid} 40%, ${mid} 70%, var(--ink) 70%)`;
  }
  if (chart.rest) return `linear-gradient(to right, ${red} 50%, ${CAT_COLOR[chart.rest]} 50%)`;
  if (chart.cats.some((x) => x.id === "L")) {
    return `linear-gradient(to right, ${red} 40%, ${CAT_COLOR.L} 40%, ${CAT_COLOR.L} 70%, var(--ink) 70%)`;
  }
  return `linear-gradient(to right, ${red} 50%, var(--ink) 50%)`;
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-pressed={active} onClick={onClick} className={cx(styles.chip, active && styles.chipActive)}>
      {children}
    </button>
  );
}

/**
 * Tabelle preflop a 100bb (SPEC §13): cinque modalità, griglia 13×13 e ispezione della mano.
 * Con `value` e `onChange` lo stato viene da fuori (l'indirizzo della schermata); senza, è interno.
 */
export function PreflopView({ value, onChange }: { value?: PreflopState; onChange?: (s: PreflopState) => void } = {}) {
  const [mode, setModeState] = useState<Mode>(value?.mode ?? "apertura");
  const [sel, setSel] = useState<Record<Mode, string>>(() =>
    value ? { ...DEFAULT_SCENARIO, [value.mode]: value.scenario } : DEFAULT_SCENARIO,
  );
  const [hand, setHandState] = useState<Hand | null>(value?.hand ?? null);
  const key = sel[mode];
  const chart = useMemo(() => chartFor(mode, key), [mode, key]);

  // L'indirizzo cambiato da fuori (link da una mano, Indietro) riallinea la vista.
  useEffect(() => {
    if (!value) return;
    setModeState(value.mode);
    setSel((s) => (s[value.mode] === value.scenario ? s : { ...s, [value.mode]: value.scenario }));
    setHandState(value.hand);
  }, [value]);

  // Arrivando con una mano da ispezionare, la si porta in vista.
  const inspectRef = useRef<HTMLDivElement>(null);
  const initialHand = useRef(value?.hand ?? null);
  useEffect(() => {
    if (initialHand.current) inspectRef.current?.scrollIntoView?.({ block: "center" });
  }, []);

  const emit = (next: PreflopState) => onChange?.(next);
  const setMode = (m: Mode) => {
    setModeState(m);
    setHandState(null);
    emit({ mode: m, scenario: sel[m], hand: null });
  };
  const setKey = (k: string) => {
    setSel((s) => ({ ...s, [mode]: k }));
    emit({ mode, scenario: k, hand });
  };
  const setHand = (h: Hand | null) => {
    setHandState(h);
    emit({ mode, scenario: key, hand: h });
  };
  const [facingHero = "", facingOpener = ""] = mode === "facing" ? key.split("_") : [];

  return (
    <div className={styles.root}>
      <div className={styles.modes} role="group" aria-label="Modalità">
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            aria-pressed={mode === m.id}
            onClick={() => setMode(m.id)}
            className={cx(styles.mode, mode === m.id && styles.modeActive)}
          >
            {m.label}
          </button>
        ))}
      </div>

      {mode === "facing" ? (
        <div className={styles.picker}>
          <div className={styles.pickerLabel} id="preflop-hero">
            Tu sei in
          </div>
          <div className={styles.chips} role="group" aria-labelledby="preflop-hero">
            {Object.entries(FACING_OPENERS).map(([h, openers]) => (
              <Chip
                key={h}
                active={facingHero === h}
                onClick={() => setKey(h + "_" + (openers.includes(facingOpener) ? facingOpener : openers[openers.length - 1]))}
              >
                {h}
              </Chip>
            ))}
          </div>
          <div className={styles.pickerLabel} id="preflop-opener">
            Ha rilanciato
          </div>
          <div className={styles.chips} role="group" aria-labelledby="preflop-opener">
            {(FACING_OPENERS[facingHero] ?? []).map((o) => (
              <Chip key={o} active={facingOpener === o} onClick={() => setKey(facingHero + "_" + o)}>
                {o}
              </Chip>
            ))}
          </div>
        </div>
      ) : (
        <div className={styles.scenarios} role="group" aria-label="Scenario">
          {scenarioKeys(mode).map((k) => (
            <Chip key={k} active={key === k} onClick={() => setKey(k)}>
              {scenarioLabel(mode, k)}
            </Chip>
          ))}
        </div>
      )}

      <div className={styles.panel}>
        <h3 className={styles.title}>{chart.title}</h3>
        <div className={styles.legend}>
          {chart.cats.map((c) => (
            <span key={c.id} className={styles.legendItem}>
              <span
                className={cx(styles.swatch, c.id === "M" && styles.swatchMixed)}
                style={{ background: c.id === "M" ? mixedSwatch(chart) : CAT_COLOR[c.id] }}
              />
              {c.label} <span className={styles.legendPct}>{fmtPct(c.pct ?? pctOfSet(c.set))}</span>
            </span>
          ))}
          <span className={styles.legendFold}>
            <span className={cx(styles.swatch, styles.swatchFold)} />
            Fold
          </span>
        </div>
        {chart.extra && <p className={styles.extra}>{chart.extra}</p>}

        <div className={styles.scroll}>
          <div className={styles.grid}>
            {ALL_HANDS.map((h) => {
              const c = catOfHand(chart, h);
              const picked = hand === h;
              return (
                <button
                  key={h}
                  type="button"
                  className={styles.cell}
                  data-cat={c}
                  aria-pressed={picked}
                  aria-label={h + ": " + catLabel(chart, c, h).toLowerCase()}
                  onClick={() => setHand(picked ? null : h)}
                  style={{ background: cellBackground(chart, c, h) }}
                >
                  {h}
                </button>
              );
            })}
          </div>
        </div>
        <p className={styles.hint}>
          Sulla diagonale le coppie, sopra la diagonale le suited (s), sotto le offsuit (o). Tocca una mano per vedere
          cosa fai in tutti gli scenari di questa modalità.
        </p>

        {hand && (
          <div ref={inspectRef} className={styles.inspect} role="region" aria-label={"Azioni con " + hand}>
            <div className={styles.inspectHand}>{hand}</div>
            <dl className={styles.inspectList}>
              {scenarioKeys(mode).map((k) => {
                const ch = chartFor(mode, k);
                const c = catOfHand(ch, hand);
                return (
                  <div key={k} className={styles.inspectRow}>
                    <dt>{scenarioLabel(mode, k)}</dt>
                    <dd data-cat={c}>{catLabel(ch, c, hand)}</dd>
                  </div>
                );
              })}
            </dl>
          </div>
        )}
      </div>

      <p className={styles.note}>{MODE_NOTE[mode]}</p>
    </div>
  );
}
