import { useEffect, useMemo, useState } from "react";
import { MAP, STATUS_LABEL, STATUS_ORDER, THEORY, type Status } from "./data";
import { comingSoon, entryInfo, matches, overallStatus, setEntryStatus, type StatusMap } from "./links";
import styles from "./TheoryView.module.css";

const INFO = entryInfo(MAP);
const AREAS = MAP.filter((a) => THEORY.some((e) => INFO[e.id]?.area.id === a.id));
const COMING_SOON = comingSoon(MAP);

const cx = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(" ");

export interface TheoryViewProps {
  /** Stato salvato per argomento (tabella `study`). */
  status: StatusMap;
  /** «Segna come»: stati da salvare per gli argomenti collegati alla voce. */
  onSetStatus: (patch: StatusMap) => void;
  /** Voce da aprire e su cui scorrere (dall'indirizzo `#/teoria/<id>`). */
  openId?: string | null;
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg className={cx(styles.chevron, open && styles.chevronOpen)} width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg className={styles.searchIcon} width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M20 20l-4-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/** Voci di teoria raggruppate per macroarea, con ricerca e stato di studio (SPEC §15.5). */
export function TheoryView({ status, onSetStatus, openId = null }: TheoryViewProps) {
  const [q, setQ] = useState("");
  const [openEntry, setOpenEntry] = useState<string | null>(openId);
  const needle = q.trim();

  // Una voce chiesta dall'indirizzo si apre e la pagina ci scorre sopra.
  useEffect(() => {
    if (!openId) return;
    setOpenEntry(openId);
    const el = document.getElementById("entry-" + openId);
    el?.scrollIntoView?.({ behavior: "smooth", block: "start" });
  }, [openId]);

  const groups = useMemo(
    () =>
      AREAS.map((area) => ({ area, entries: THEORY.filter((e) => INFO[e.id]?.area.id === area.id && matches(e, needle)) })).filter(
        (g) => g.entries.length > 0,
      ),
    [needle],
  );

  return (
    <div className={styles.root}>
      <div className={styles.search}>
        <SearchIcon />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Cerca un concetto (per esempio MDF, squeeze, blocker)…"
          aria-label="Cerca nella teoria"
          className={styles.searchInput}
        />
      </div>

      {needle && groups.length === 0 && <p className={styles.empty}>Nessuna voce trovata.</p>}

      {groups.map(({ area, entries }) => (
        <section key={area.id} className={styles.area} aria-labelledby={"area-" + area.id}>
          <h2 id={"area-" + area.id} className={styles.areaTitle} style={{ borderBottomColor: area.color }}>
            {area.title}
          </h2>
          <div className={styles.entries}>
            {entries.map((e) => {
              const open = openEntry === e.id || !!needle;
              const topics = INFO[e.id]?.topics ?? [];
              const overall = overallStatus(e.id, status);
              return (
                <article key={e.id} id={"entry-" + e.id} className={styles.card}>
                  <button
                    type="button"
                    className={styles.cardHead}
                    aria-expanded={open}
                    aria-controls={"entry-body-" + e.id}
                    onClick={() => setOpenEntry(openEntry === e.id ? null : e.id)}
                  >
                    <span>
                      <span className={styles.modulo}>{e.modulo}</span>
                      <span className={styles.cardTitle}>{e.title}</span>
                    </span>
                    <span className={styles.cardIcons}>
                      <span className={styles.dot} data-status={overall} role="img" aria-label={"Stato: " + STATUS_LABEL[overall]} />
                      <Chevron open={open} />
                    </span>
                  </button>
                  {open && (
                    <div id={"entry-body-" + e.id} className={styles.cardBody}>
                      {e.body.map((p, i) => (
                        <p key={i} className={styles.paragraph}>
                          {p}
                        </p>
                      ))}
                      {e.esempio && (
                        <div className={styles.example}>
                          <span className={styles.exampleLabel}>Esempio · </span>
                          {e.esempio}
                        </div>
                      )}
                      <div className={styles.markAs} role="group" aria-label={"Segna «" + e.title + "» come"}>
                        <span className={styles.markAsLabel}>Segna come</span>
                        {STATUS_ORDER.map((s: Status) => (
                          <button
                            key={s}
                            type="button"
                            className={styles.statusButton}
                            data-status={s}
                            aria-pressed={overall === s}
                            onClick={() => onSetStatus(setEntryStatus(e.id, s))}
                          >
                            {STATUS_LABEL[s]}
                          </button>
                        ))}
                      </div>
                      <div className={styles.topics}>Argomenti collegati: {topics.map((t) => t.label).join(" · ")}</div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      ))}

      {!needle && COMING_SOON.length > 0 && (
        <section className={styles.soon} aria-label="In preparazione">
          <div className={styles.soonLabel}>In preparazione</div>
          {COMING_SOON.map((x) => (
            <div key={x.area.id} className={styles.soonArea}>
              <div className={styles.soonTitle}>{x.area.title}</div>
              <div className={styles.soonTopics}>{x.topics.map((t) => t.label).join(" · ")}</div>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
