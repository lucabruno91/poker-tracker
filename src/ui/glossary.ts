import type { Position } from "../types";
import type { StatKey } from "../stats/reference";

/**
 * Spiegazioni degli acronimi mostrate nei tooltip. Coerenti con le definizioni
 * della SPEC §6 (statistiche 6.5, posizioni 6.4, all-in EV 6.11).
 */
export const STAT_GLOSSARY: Record<StatKey, string> = {
  vpip: "Voluntarily Put $ In Pot: percentuale di mani in cui metti soldi nel piatto di tua scelta preflop (call o rilancio). I blind obbligatori non contano.",
  pfr: "Pre-Flop Raise: percentuale di mani in cui rilanci preflop.",
  threeBet: "3-bet: rilancio sopra un'apertura (il terzo «bet» preflop). Percentuale delle volte in cui lo fai quando ne hai l'occasione.",
  foldTo3Bet: "Percentuale delle volte in cui, dopo aver aperto, abbandoni la mano quando un avversario ti fa 3-bet.",
  steal: "Steal: rilancio da CO, BTN o SB quando prima di te hanno foldato tutti, per rubare i bui. Percentuale sulle occasioni.",
  foldToSteal: "Percentuale delle volte in cui, da SB o BB, abbandoni la mano contro uno steal (prima tua azione, nessuno ha chiamato o rilanciato in mezzo).",
  cbet: "Continuation bet: puntata al flop di chi ha rilanciato per ultimo preflop, quando nessuno ha ancora puntato. Percentuale sulle occasioni.",
  cbetTurn: "Seconda barrel: puntata al turn di chi ha fatto c-bet al flop senza essere rilanciato, quando nessuno ha ancora puntato al turn. Percentuale sulle occasioni.",
  foldCbet: "Percentuale delle volte in cui abbandoni la mano quando un avversario ti fa c-bet al flop (prima tua azione dopo la c-bet, finché nessuno l'ha rilanciata).",
  raiseCbet: "Percentuale delle volte in cui rilanci la c-bet al flop: check-raise fuori posizione, raise in posizione. Sulle stesse occasioni del fold contro c-bet.",
  wtsd: "Went To ShowDown: percentuale delle mani in cui hai visto il flop e sei arrivato allo showdown.",
  wsd: "Won $ at ShowDown: percentuale degli showdown in cui vinci almeno una parte del piatto.",
  af: "Aggression Factor: (puntate + rilanci) diviso call, dal flop in poi. Sopra 1 sei più aggressivo che passivo.",
};

export const POSITION_GLOSSARY: Record<Position, string> = {
  UTG: "Under The Gun: primo a parlare preflop, subito dopo i blind. La posizione più svantaggiata.",
  HJ: "Hijack: due posti prima del bottone.",
  CO: "Cutoff: il posto subito prima del bottone.",
  BTN: "Button (bottone): parla per ultimo dopo il flop, la posizione migliore.",
  SB: "Small blind: posta mezzo big blind obbligatorio e parla per primo dopo il flop.",
  BB: "Big blind: posta un big blind obbligatorio; preflop parla per ultimo.",
  EP: "Early position: posizioni iniziali ai tavoli con più di 6 giocatori.",
};

export const TERM_GLOSSARY = {
  bb: "Big blind: il risultato espresso in big blind, indipendente dallo stake (a €0,01/€0,02 un bb vale €0,02).",
  bb100: "bb/100: big blind vinti ogni 100 mani giocate. È il tasso di vincita.",
  showdown: "Showdown: le mani arrivate alla fine, con le carte mostrate o buttate. «Senza showdown»: piatti vinti o persi prima, quando qualcuno ha abbandonato.",
  allInEv: "All-in EV (Expected Value): il risultato che avresti avuto se ogni all-in prima del river fosse stato pagato secondo la tua equity, non secondo le carte uscite. Toglie la fortuna degli all-in.",
  rake: "Rake: la commissione che il sito trattiene da ogni piatto con flop (a NL2 il 5%, con un tetto per mano). Qui conta quello dei piatti che hai vinto tu.",
  sd100: "Deviazione standard in bb/100: quanto oscilla il risultato ogni 100 mani attorno alla media. Più è alta, più mani servono per capire il tuo vero win rate.",
  ci95: "Intervallo di confidenza al 95%: l'intervallo di valori del bb/100 in cui, con il 95% di probabilità, sta il tuo vero win rate. Si stringe all'aumentare delle mani.",
  allIn: "All-in: hai puntato (o chiamato) tutte le chips. Qui contano quelli heads-up prima del river, con le carte di entrambi note.",
  toCall: "Da chiamare: quanto devi mettere per pareggiare la puntata più alta, al massimo il tuo stack.",
  potOdds: "Pot odds: da chiamare diviso (piatto + puntate + da chiamare). È l'equity minima perché un call convenga.",
  spr: "SPR (Stack-to-Pot Ratio): stack effettivo diviso piatto, all'inizio della strada. Lo stack effettivo è il minore tra il tuo e il maggiore degli avversari ancora in mano. Basso = mano già impegnata.",
  equity: "Equity: la tua probabilità di vincere il piatto (pareggi a metà) contro le carte dell'avversario rimasto, mostrate allo showdown, con il board noto a quel punto. Calcolo esatto.",
  ev: "EV (Expected Value): +EV se l'equity è almeno pari alle pot odds, cioè chiamare guadagna in media; −EV se è inferiore. Considera solo il piatto attuale.",
  headToHead: "Il tuo risultato nelle mani in cui tu e l'avversario avete messo soldi volontariamente nel piatto (VPIP). Nei piatti con più giocatori conta tutto il tuo risultato della mano, che non dipende solo da lui.",
  suited: "s = suited (stesso seme), o = offsuit (semi diversi); due ranghi uguali sono una coppia. Esempio: AKs, AKo, QQ.",
} as const;

export type TermKey = keyof typeof TERM_GLOSSARY;
