import { useEffect, useMemo, useRef, useState } from "react";
import { addInto, emptyCounters } from "../../stats/aggregate";
import { buildResultSeries, scopeSessions, sessionAtRange, summarizeRange, type ResultSeries } from "../../stats/series";
import { CumulativeChart, type ChartRange } from "../CumulativeChart";
import { HandList, PAGE_SIZE, Pager } from "../HandList";
import { useDismiss } from "../useDismiss";
import { useLiveQuery } from "dexie-react-hooks";
import { Kpi, signClass, StatsGrid } from "../components";
import { formatBb, formatDate, formatEuro, formatSigned } from "../format";
import { href, replaceQuery } from "../router";
import { filterSignature, parseApplied, parseSelection, selectionQuery } from "../selectionUrl";
import { db, labelFor, useFilter, useHandNotes, usePlayers, type AppData } from "../data";
import { ClaudeExportBox } from "../ClaudeExportBox";
import { buildGroupExport } from "../../export/claudeExport";
import { FilterBar } from "../FilterBar";
import { PositionTable } from "../PositionTable";
import { PreflopSolverTable } from "../PreflopSolver";
import { WeekStatsTable } from "../WeekStats";
import { SituationTable } from "../SituationTable";
import { WinrateConfidenceBox } from "../WinrateConfidence";
import { RakeBox } from "../RakeBox";
import { OpponentTypeTables } from "../OpponentTypeTables";
import { CbetContextTable } from "../CbetContextTable";
import { heroRake } from "../../stats/rake";
import { StartingHandsGrid } from "../StartingHandsGrid";
import type { Hand, HandNote, Label, Session } from "../../types";
import { restrictAllIn, useAllInEv, type AllInEvState } from "../useAllInEv";
import { TERM_GLOSSARY } from "../glossary";
import { Term } from "../Term";

/** Riga sotto il grafico: all-in considerati e differenza tra risultato reale e atteso. */
function AllInSummary({ state }: { state: AllInEvState }) {
  const { spots, multiway, computed, done, actualBb, expectedBb } = state;
  if (spots.length === 0 && multiway === 0) return null;
  const excluded = multiway > 0 ? ` (${multiway} a più giocatori esclusi)` : "";
  if (!done) {
    return (
      <p className="small muted" role="status">
        Calcolo dell'all-in EV: {computed} di {spots.length} all-in{excluded}…
      </p>
    );
  }
  const luck = actualBb - expectedBb;
  return (
    <p className="small" role="status">
      <strong>
        <Term tip={TERM_GLOSSARY.allIn}>All-in</Term> prima del river:
      </strong>{" "}
      {spots.length}
      {excluded} · risultato reale <span className={`num ${signClass(actualBb)}`}>{formatBb(actualBb)}</span>, atteso{" "}
      <span className={`num ${signClass(expectedBb)}`}>{formatBb(expectedBb)}</span> · fortuna{" "}
      <span className={`num ${signClass(luck)}`}>{formatBb(luck)}</span>
    </p>
  );
}

const CHART_HIDDEN_KEY = "chartHidden";

/** Mani dell'hero delle sessioni, nell'ordine delle sessioni. */
function heroHandsOf(sessions: Session[], handsById: Map<string, Hand>, hero: string | null): Hand[] {
  const out: Hand[] = [];
  if (!hero) return out;
  for (const s of sessions) {
    for (const id of s.handIds) {
      const h = handsById.get(id);
      if (h && h.players.some((p) => p.name === hero)) out.push(h);
    }
  }
  return out;
}

/** Linee nascoste salvate (JSON di etichette); valori non validi → nessuna. */
export function parseHiddenLines(value: unknown): string[] {
  if (typeof value !== "string") return [];
  try {
    const data: unknown = JSON.parse(value);
    return Array.isArray(data) ? data.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

/** Riepilogo ed elenco delle mani del tratto selezionato nel grafico (SPEC §6.9). */
function SelectionPanel(props: {
  series: ResultSeries;
  range: ChartRange;
  sessions: Session[];
  handsById: Map<string, Hand>;
  hero: string | null;
  onClear: () => void;
  /** Selezione applicata a tutto il Riepilogo, e come cambiarlo. */
  applied: boolean;
  onApply: (applied: boolean) => void;
  labelOf: (name: string) => Label | null;
  notes: Map<string, HandNote>;
}) {
  const { series, range, sessions, handsById, hero, onClear, applied, onApply, labelOf, notes } = props;
  const [page, setPage] = useState(1);
  const sum = useMemo(() => summarizeRange(series, range[0], range[1]), [series, range]);
  const hands = useMemo(
    () => sum.handIds.map((id) => handsById.get(id)).filter((h): h is Hand => h !== undefined),
    [sum, handsById],
  );
  const sessionId = sessionAtRange(series, sum.from, sum.to);
  const session = sessionId ? sessions.find((x) => x.id === sessionId) : undefined;

  // Nuova selezione: si riparte dalla prima pagina. Niente scroll automatico:
  // il pannello compare sotto il grafico e la pagina resta dov'è.
  useEffect(() => setPage(1), [range]);

  const pages = Math.max(1, Math.ceil(hands.length / PAGE_SIZE));
  const shown = hands.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const bb = (v: number) => <span className={`num ${signClass(v)}`}>{formatBb(v)}</span>;

  return (
    <div className="selection-panel">
      <div className="row">
        <p className="small" role="status" aria-live="polite" style={{ margin: 0 }}>
          <strong>
            {session ? `${session.table} · ${formatDate(session.date)}` : `Mani ${sum.from + 1}–${sum.to + 1}`}
          </strong>{" "}
          ({sum.count} {sum.count === 1 ? "mano" : "mani"}) · risultato {bb(sum.totalBb)} · showdown {bb(sum.showdownBb)} ·
          senza showdown {bb(sum.nonShowdownBb)}
        </p>
        <span className="spacer" />
        {session && <a href={href.session(session.id)}>Apri la sessione</a>}
        <button type="button" aria-pressed={applied} onClick={() => onApply(!applied)}>
          {applied ? "Togli dal riepilogo" : "Applica al riepilogo"}
        </button>
        <button type="button" onClick={onClear}>
          Azzera selezione
        </button>
      </div>
      <HandList hands={shown} hero={hero} notes={notes} />
      <Pager page={page} pages={pages} onPage={setPage} />
      {hero && (
        <ClaudeExportBox
          resetKey={`${sum.from}-${sum.to}`}
          build={() =>
            buildGroupExport({
              title: session
                ? `Sessione ${session.table} (selezione del grafico)`
                : `Selezione del grafico: mani ${sum.from + 1}–${sum.to + 1}`,
              hands,
              hero,
              labelOf,
              notes,
            })
          }
        />
      )}
    </div>
  );
}

export function SummaryScreen({ data, query = "" }: { data: AppData; query?: string }) {
  const filterState = useFilter(data);
  const { handsById, hero } = data;
  // Sessioni del filtro: il grafico e l'all-in EV restano sempre su queste.
  const filtered = filterState.sessions;
  const filteredHeroHands = useMemo(() => heroHandsOf(filtered, handsById, hero), [filtered, handsById, hero]);
  const allInAll = useAllInEv(filteredHeroHands, hero);
  const series = useMemo(
    () => buildResultSeries(filtered, handsById, hero, allInAll.expected),
    [filtered, handsById, hero, allInAll.expected],
  );

  // La selezione del grafico sta nell'URL (`#/?sel=…&f=…`): sopravvive
  // all'apertura di una mano e al ritorno con «Indietro». Se il filtro è
  // cambiato rispetto a quando è stata fatta, viene ignorata. Con `applica=1`
  // limita tutto il Riepilogo tranne il grafico.
  const signature = filterSignature(filterState.filter, filterState.today);
  const count = series.total.length;
  const selection = useMemo(() => parseSelection(query, signature, count), [query, signature, count]);
  const applied = selection !== null && parseApplied(query);
  const setSelection = (range: ChartRange | null, apply = applied) =>
    replaceQuery("#/", selectionQuery(range, signature, apply && range !== null));
  // Un clic fuori dal grafico e dal pannello, o Esc, toglie la selezione;
  // non quando è applicata al Riepilogo, che resta finché non la si toglie.
  const selectionArea = useRef<HTMLDivElement>(null);
  useDismiss(selectionArea, selection !== null && !applied, () => setSelection(null));

  const scope = useMemo(() => (applied && selection ? summarizeRange(series, selection[0], selection[1]) : null), [applied, selection, series]);
  const sessions = useMemo(
    () => (scope && hero ? scopeSessions(filtered, series, scope.from, scope.to, handsById, hero) : filtered),
    [scope, filtered, series, handsById, hero],
  );

  const { counters, net, rebuys, heroHands } = useMemo(() => {
    const counters = emptyCounters();
    let net = 0;
    let rebuys = 0;
    for (const s of sessions) {
      addInto(counters, s.hero);
      net += s.net;
      rebuys += s.rebuys;
    }
    return { counters, net, rebuys, heroHands: heroHandsOf(sessions, handsById, hero) };
  }, [sessions, handsById, hero]);

  const allIn = useMemo(
    () => (scope ? restrictAllIn(allInAll, new Set(scope.handIds), handsById, hero) : allInAll),
    [scope, allInAll, handsById, hero],
  );
  // Cumulato dell'ambito, da zero: tutta la serie o solo il tratto applicato.
  const cumulative = useMemo(() => {
    if (!scope) return series.total;
    const base = scope.from > 0 ? (series.total[scope.from - 1] ?? 0) : 0;
    return series.total.slice(scope.from, scope.to + 1).map((v) => v - base);
  }, [scope, series]);
  const rake = useMemo(() => (hero ? heroRake(heroHands, hero) : null), [heroHands, hero]);
  const players = usePlayers(data.hands);
  const notes = useHandNotes();
  // Etichetta effettiva di ogni avversario, calcolata una volta per nome.
  const labelOf = useMemo(() => {
    const cache = new Map<string, Label | null>();
    return (name: string): Label | null => {
      let l = cache.get(name);
      if (l === undefined) cache.set(name, (l = labelFor(name, players, data.profiles).label));
      return l;
    };
  }, [players, data.profiles]);

  // Linee nascoste del grafico, salvate tra le visite (impostazione `chartHidden`).
  const savedHidden = useLiveQuery(async () => (await db.settings.get(CHART_HIDDEN_KEY))?.value ?? null, []);
  const hiddenLines = useMemo(() => parseHiddenLines(savedHidden), [savedHidden]);
  const toggleLine = (label: string) => {
    const next = hiddenLines.includes(label) ? hiddenLines.filter((l) => l !== label) : [...hiddenLines, label];
    void db.settings.put({ key: CHART_HIDDEN_KEY, value: JSON.stringify(next) });
  };
  const totalBb = cumulative[cumulative.length - 1] ?? 0;
  const scopedSession = scope ? sessionAtRange(series, scope.from, scope.to) : null;
  const scopeLabel = scope
    ? (() => {
        const sess = scopedSession ? filtered.find((x) => x.id === scopedSession) : undefined;
        return sess ? `${sess.table} · ${formatDate(sess.date)}` : `mani ${scope.from + 1}–${scope.to + 1}`;
      })()
    : "";

  if (data.sessions.length === 0) {
    return (
      <>
        <h1>Riepilogo</h1>
        <p>
          Nessuna sessione in archivio. <a href={href.import()}>Importa le hand history</a> per iniziare.
        </p>
      </>
    );
  }

  // bb/100 dal risultato in bb sommato mano per mano: corretto anche con stake diversi.
  const per100 = counters.hands > 0 ? (100 * totalBb) / counters.hands : null;

  return (
    <>
      <h1>Riepilogo</h1>
      <p className="muted small">Hero: {hero ?? "—"}</p>
      <FilterBar data={data} state={filterState} />
      {scope && (
        <div className="card scope-bar" role="status">
          <div className="row">
            <span>
              <strong>Riepilogo limitato a:</strong> {scopeLabel} ({scope.count} {scope.count === 1 ? "mano" : "mani"})
            </span>
            <span className="spacer" />
            <button type="button" onClick={() => setSelection(selection, false)} aria-label="Togli la limitazione del riepilogo">
              ✕ Togli
            </button>
          </div>
          <p className="small muted" style={{ margin: "0.5rem 0 0" }}>
            Il grafico resta sul filtro e mostra il tratto evidenziato. I numeri dei riquadri non aprono la lista Mani, che
            non conosce il tratto.
          </p>
        </div>
      )}
      {filtered.length === 0 ? (
        <p className="muted">Nessuna sessione corrisponde al filtro.</p>
      ) : (
        <>
          <div className="kpis">
            <Kpi label="Sessioni" value={String(sessions.length)} />
            <Kpi label="Mani" value={String(counters.hands)} />
            <Kpi label={<>Risultato (<Term tip={TERM_GLOSSARY.bb}>bb</Term>)</>} value={formatBb(totalBb)} cls={signClass(totalBb)} />
            <Kpi label="Risultato €" value={formatEuro(net, true)} cls={signClass(net)} />
            <Kpi
              label={<Term tip={TERM_GLOSSARY.bb100}>bb/100</Term>}
              value={formatSigned(per100)}
              cls={signClass(per100 ?? 0)}
            />
            <Kpi label="Ricariche" value={formatEuro(rebuys)} />
          </div>

          <section className="card">
            <h2 style={{ marginTop: 0 }}>
              Risultato cumulato (<Term tip={TERM_GLOSSARY.bb}>bb</Term>)
            </h2>
            <div ref={selectionArea}>
              <CumulativeChart
                lines={[
                  { label: "Totale", points: series.total, className: "line-total" },
                  { label: "Showdown", tip: TERM_GLOSSARY.showdown, points: series.showdown, className: "line-sd" },
                  { label: "Senza showdown", tip: TERM_GLOSSARY.showdown, points: series.nonShowdown, className: "line-nsd" },
                  ...(series.allInEv.length > 0
                    ? [{ label: "All-in EV", tip: TERM_GLOSSARY.allInEv, points: series.allInEv, className: "line-ev" }]
                    : []),
                ]}
                sessionStarts={series.sessionStarts}
                dateMarks={series.dayStarts}
                selection={selection}
                onSelect={setSelection}
                hidden={hiddenLines}
                onToggleLine={toggleLine}
              />
              {selection && (
                <SelectionPanel
                  series={series}
                  range={selection}
                  sessions={filtered}
                  handsById={handsById}
                  hero={hero}
                  onClear={() => setSelection(null)}
                  applied={applied}
                  onApply={(a) => setSelection(selection, a)}
                  labelOf={labelOf}
                  notes={notes}
                />
              )}
            </div>
            <AllInSummary state={allIn} />
            <p className="small muted">
              Le linee verticali separano le sessioni. «Showdown»: mani in cui hai mostrato o buttato le carte allo
              showdown; «senza showdown»: piatti vinti o persi prima. Una linea senza showdown in discesa di solito vuol dire
              che abbandoni troppo spesso o che i tuoi bluff non passano.
            </p>
          </section>

          <section className="card">
            <h2 style={{ marginTop: 0 }}>Quanto è affidabile il bb/100</h2>
            <WinrateConfidenceBox cumulative={cumulative} />
          </section>

          {rake && (
            <section className="card">
              <h2 style={{ marginTop: 0 }}>Rake</h2>
              <RakeBox rake={rake} net={net} netBb={totalBb} />
            </section>
          )}

          <section className="card">
            <h2 style={{ marginTop: 0 }}>Le tue statistiche</h2>
            <StatsGrid counters={counters} compare />
            <p className="small muted">Intervalli ottimali per un regular 6-max. In rosso i valori fuori, con cosa significano.</p>
            <WeekStatsTable sessions={sessions} handsById={handsById} />
          </section>

          {hero && (
            <section className="card">
              <h2 style={{ marginTop: 0 }}>Dove vinci e dove perdi</h2>
              <SituationTable hands={heroHands} hero={hero} links={!scope} />
            </section>
          )}

          {hero && (
            <section className="card">
              <h2 style={{ marginTop: 0 }}>C-bet per tipo di piatto</h2>
              <CbetContextTable hands={heroHands} hero={hero} links={!scope} />
            </section>
          )}

          {hero && (
            <section className="card">
              <h2 style={{ marginTop: 0 }}>Contro chi vinci</h2>
              <OpponentTypeTables hands={heroHands} hero={hero} labelOf={labelOf} />
            </section>
          )}

          {hero && (
            <section className="card">
              <h2 style={{ marginTop: 0 }}>Preflop contro il solver</h2>
              <PreflopSolverTable hands={heroHands} hero={hero} links={!scope} />
              <p className="small muted">
                Le tue decisioni negli spot con una tabella da solver (schermata Preflop): apertura, BB contro il limp del SB,
                contro un solo rilancio senza call prima di te, SB contro la 3-bet del BB. «In linea»: la tabella gioca
                sempre la tua azione; «mista»: la gioca a volte; «deviazione»: non la gioca mai. I numeri aprono le mani.
              </p>
            </section>
          )}

          {hero && (
            <section className="card">
              <h2 style={{ marginTop: 0 }}>Per posizione</h2>
              <PositionTable hands={heroHands} player={hero} />
            </section>
          )}

          {hero && (
            <section className="card">
              <h2 style={{ marginTop: 0 }}>Per mano iniziale</h2>
              <StartingHandsGrid hands={heroHands} hero={hero} />
            </section>
          )}
        </>
      )}
    </>
  );
}
