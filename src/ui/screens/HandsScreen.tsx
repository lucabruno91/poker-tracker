import { useEffect, useMemo, useState } from "react";
import {
  describeHandFilter, filterHands, handQuery, pageOf, parseCardsQuery, parseHandQuery,
  type HandFilter, type HandKind, type HandResult, type HandSort, type PreflopFilter,
} from "../../stats/handFilters";
import { SPOT_KIND_LABEL, SPOT_KINDS, type SpotKind } from "../../stats/preflopDecisions";
import { SITUATION_LABEL, SITUATIONS, type Situation } from "../../stats/situations";
import { FLOP_POSITION_LABEL, POT_TYPE_LABEL, POT_TYPES, type FlopPosition, type PotType } from "../../stats/potTypes";
import { POSITION_ORDER } from "../../stats/byPosition";
import { HAND_TAGS, type Hand, type HandTag, type Position } from "../../types";
import { signClass } from "../components";
import { HandList, PAGE_SIZE, Pager } from "../HandList";
import { formatBb } from "../format";
import { href, replaceQuery } from "../router";
import { labelFor, useFilter, useHandNotes, usePlayers, type AppData } from "../data";
import { ClaudeExportBox } from "../ClaudeExportBox";
import { buildGroupExport } from "../../export/claudeExport";
import { FilterBar } from "../FilterBar";

/** Mani dell'hero nelle sessioni che rispettano periodo e stake. */
export function useHeroHands(data: AppData): Hand[] {
  const { sessions } = useFilter(data);
  return useMemo(
    () => sessions.flatMap((s) => s.handIds.map((id) => data.handsById.get(id)).filter((h): h is Hand => h !== undefined)),
    [sessions, data.handsById],
  );
}

export function HandsScreen({ data, query }: { data: AppData; query: string }) {
  const filterState = useFilter(data);
  const all = useHeroHands(data);
  const hero = data.hero;
  const f = useMemo(() => parseHandQuery(query), [query]);
  const notes = useHandNotes();
  const players = usePlayers(data.hands);
  const list = useMemo(() => (hero ? filterHands(all, hero, f, notes) : []), [all, hero, f, notes]);

  const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const page = Math.min(pageOf(query), pages);
  const shown = list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const totalBb = list.reduce((a, h) => a + (h.net[hero ?? ""] ?? 0) / h.bb, 0);
  const listQuery = handQuery(f); // senza pagina: è la lista da cui si apre una mano

  const update = (patch: Partial<HandFilter>) => {
    const next: HandFilter = { ...f, ...patch };
    for (const k of Object.keys(patch) as (keyof HandFilter)[]) {
      if (next[k] === undefined || next[k] === "") delete next[k];
    }
    replaceQuery("#/mani", handQuery(next));
  };
  const cardsInvalid = Boolean(f.cards && !parseCardsQuery(f.cards));
  const [cardsText, setCardsText] = useState(f.cards ?? "");
  useEffect(() => setCardsText(f.cards ?? ""), [f.cards]);
  const goPage = (n: number) => {
    replaceQuery("#/mani", handQuery(f, n));
    window.scrollTo(0, 0);
  };

  if (data.sessions.length === 0) {
    return (
      <>
        <h1>Mani</h1>
        <p>
          Nessuna mano in archivio. <a href={href.import()}>Importa le hand history</a>.
        </p>
      </>
    );
  }

  return (
    <>
      <h1>Mani</h1>
      <FilterBar data={data} state={filterState} />

      <div className="card filter-bar" role="group" aria-label="Filtri della lista">
        {f.opponent && (
          <div className="row" style={{ marginBottom: "0.5rem" }}>
            <span>
              Contro: <a href={href.opponent(f.opponent)}>{f.opponent}</a>
            </span>
            <button type="button" aria-label={`Togli il filtro contro ${f.opponent}`} onClick={() => update({ opponent: undefined })}>
              ✕
            </button>
            <span className="small muted">mani in cui avete messo entrambi soldi volontariamente preflop</span>
          </div>
        )}
        <div className="row">
          <label htmlFor="hf-pos">Posizione</label>
          <select id="hf-pos" value={f.position ?? ""} onChange={(e) => update({ position: (e.target.value || undefined) as Position | undefined })}>
            <option value="">Tutte</option>
            {POSITION_ORDER.filter((p) => p !== "EP").map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <label htmlFor="hf-kind">Tipo</label>
          <select id="hf-kind" value={f.kind ?? ""} onChange={(e) => update({ kind: (e.target.value || undefined) as HandKind | undefined })}>
            <option value="">Tutte</option>
            <option value="showdown">Arrivate allo showdown</option>
            <option value="allin">Con un all-in</option>
            <option value="vpip">Giocate (VPIP)</option>
          </select>

          <label htmlFor="hf-res">Risultato</label>
          <select id="hf-res" value={f.result ?? ""} onChange={(e) => update({ result: (e.target.value || undefined) as HandResult | undefined })}>
            <option value="">Tutte</option>
            <option value="won">Vinte</option>
            <option value="lost">Perse</option>
          </select>

          <label htmlFor="hf-cards">Carte</label>
          <input
            id="hf-cards"
            type="search"
            placeholder="es. AKs, AK, QQ"
            size={8}
            value={cardsText}
            aria-invalid={cardsInvalid}
            aria-describedby="hf-cards-help"
            onChange={(e) => {
              setCardsText(e.target.value);
              update({ cards: e.target.value.trim() || undefined });
            }}
          />

          <label htmlFor="hf-tag">Tag</label>
          <select id="hf-tag" value={f.tag ?? ""} onChange={(e) => update({ tag: (e.target.value || undefined) as HandFilter["tag"] })}>
            <option value="">Tutte</option>
            <option value="any">Con un tag o una nota</option>
            {(Object.keys(HAND_TAGS) as HandTag[]).map((t) => (
              <option key={t} value={t}>
                {HAND_TAGS[t]}
              </option>
            ))}
          </select>

          <label htmlFor="hf-preflop">Preflop</label>
          <select id="hf-preflop" value={f.preflop ?? ""} onChange={(e) => update({ preflop: (e.target.value || undefined) as PreflopFilter | undefined })}>
            <option value="">Tutte</option>
            <option value="solver">Spot da solver</option>
            <option value="deviation">Deviazioni</option>
            <option value="mixed">Miste</option>
            <option value="inline">In linea</option>
          </select>

          <label htmlFor="hf-spot">Spot</label>
          <select id="hf-spot" value={f.spot ?? ""} onChange={(e) => update({ spot: (e.target.value || undefined) as SpotKind | undefined })}>
            <option value="">Tutti</option>
            {SPOT_KINDS.map((k) => (
              <option key={k} value={k}>
                {SPOT_KIND_LABEL[k]}
              </option>
            ))}
          </select>

          <label htmlFor="hf-situation">Situazione</label>
          <select id="hf-situation" value={f.situation ?? ""} onChange={(e) => update({ situation: (e.target.value || undefined) as Situation | undefined })}>
            <option value="">Tutte</option>
            {SITUATIONS.map((s) => (
              <option key={s} value={s}>
                {SITUATION_LABEL[s]}
              </option>
            ))}
          </select>

          <label htmlFor="hf-pot">Piatto</label>
          <select id="hf-pot" value={f.pot ?? ""} onChange={(e) => update({ pot: (e.target.value || undefined) as PotType | undefined })}>
            <option value="">Tutti</option>
            {POT_TYPES.map((t) => (
              <option key={t} value={t}>
                {POT_TYPE_LABEL[t]}
              </option>
            ))}
          </select>

          <label htmlFor="hf-flop">Al flop</label>
          <select id="hf-flop" value={f.flopPos ?? ""} onChange={(e) => update({ flopPos: (e.target.value || undefined) as FlopPosition | undefined })}>
            <option value="">Comunque</option>
            <option value="ip">{FLOP_POSITION_LABEL.ip}</option>
            <option value="oop">{FLOP_POSITION_LABEL.oop}</option>
          </select>

          <label htmlFor="hf-sort">Ordina</label>
          <select id="hf-sort" value={f.sort} onChange={(e) => update({ sort: e.target.value as HandSort })}>
            <option value="recent">Più recenti</option>
            <option value="pot">Piatto più grande</option>
            <option value="worst">Perdite maggiori</option>
            <option value="best">Vincite maggiori</option>
          </select>

          <span className="spacer" />
          {listQuery && (
            <button type="button" onClick={() => replaceQuery("#/mani", "")}>
              Azzera
            </button>
          )}
        </div>
        <p id="hf-cards-help" className={`small ${cardsInvalid ? "neg" : "muted"}`} style={{ margin: "0.5rem 0 0" }} role="status">
          {cardsInvalid
            ? `«${f.cards}» non è una mano valida: usa due ranghi (AK, T9, QQ) con s o o facoltativi.`
            : `${list.length} ${list.length === 1 ? "mano" : "mani"} · risultato `}
          {!cardsInvalid && <span className={`num ${signClass(totalBb)}`}>{formatBb(totalBb)}</span>}
        </p>
      </div>

      {shown.length === 0 ? (
        <p className="muted">Nessuna mano corrisponde ai filtri.</p>
      ) : (
        <div className="card">
          <HandList hands={shown} hero={hero} from={listQuery} notes={notes} />
          {hero && (
            <ClaudeExportBox
              resetKey={`${listQuery}|${list.length}`}
              build={() =>
                buildGroupExport({
                  title: `Lista delle mani${describeHandFilter(f) ? ` (${describeHandFilter(f)})` : ""}`,
                  hands: list,
                  hero,
                  labelOf: (name) => labelFor(name, players, data.profiles).label,
                  notes,
                })
              }
            />
          )}
        </div>
      )}

      <Pager page={page} pages={pages} onPage={goPage} />
    </>
  );
}
