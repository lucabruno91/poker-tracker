import {
  BLIND_RE, CALL_BET_RE, COLLECTED_RE, DEALT_RE, FOLD_CHECK_RE, RAISE_RE, STREET_RE, UNCALLED_RE,
} from "../parser/parseHand";
import { toCents } from "../parser/money";
import { normalizeText } from "../parser/splitHands";
import type { Cents, Hand, Position } from "../types";
import type { EquitySpot } from "./allInEv";
import { shownCards } from "./players";

export type ReplayPhase = "SETUP" | "PRE" | "FLOP" | "TURN" | "RIVER" | "SHOWDOWN" | "END";

export interface SeatState {
  seat: number;
  name: string;
  position?: Position;
  /** Chips dietro, non ancora puntate. */
  stack: Cents;
  /** Puntato nella strada corrente (davanti al posto). */
  bet: Cents;
  folded: boolean;
  allIn: boolean;
  /** Carte note: dell'hero, o degli avversari se mostrate a fine mano. */
  cards: string | null;
  /** Le carte sono scoperte a questo passo (hero sempre; avversari dallo showdown). */
  revealed: boolean;
  /** Ultima azione nella strada corrente, es. "rilancia a €0,14". */
  action?: string;
  /** Vinto in questa mano (somma dei `collected`). */
  won: Cents;
}

export interface ReplayStep {
  phase: ReplayPhase;
  /** Descrizione in italiano. */
  text: string;
  /** Giocatore che agisce a questo passo. */
  actor?: string;
  board: string[];
  /** Chips già al centro (strade precedenti). */
  pot: Cents;
  /** Rake già prelevato (solo dopo le vincite). */
  rake: Cents;
  seats: SeatState[];
  /** Situazione dell'hero prima della sua azione (solo ai passi in cui decide; i blind no). */
  decision?: HeroDecision;
}

/** Numeri della decisione dell'hero, calcolati sullo stato prima della sua azione. */
export interface HeroDecision {
  /** Da chiamare (limitato allo stack); 0 se può fare check. */
  toCall: Cents;
  /** Pot odds: da chiamare / (piatto + puntate + da chiamare); null se non c'è niente da chiamare. */
  potOdds: number | null;
  /** SPR all'inizio della strada: solo alla prima decisione dell'hero dal flop in poi. */
  spr?: number;
  /** Un solo avversario rimasto e con le carte note (mostrate allo showdown): base per l'equity. */
  equitySpot?: EquitySpot;
}

/** Pot odds: quota del piatto finale che si mette chiamando. null se non c'è niente da chiamare. */
export function potOdds(toCall: Cents, potAndBets: Cents): number | null {
  return toCall > 0 ? toCall / (potAndBets + toCall) : null;
}

/**
 * Chiamata conveniente in base alle sole pot odds: +EV se l'equity le supera
 * (o le eguaglia), −EV altrimenti. null se non c'è niente da chiamare.
 */
export function callEv(equity: number, odds: number | null): "+EV" | "−EV" | null {
  if (odds === null) return null;
  return equity >= odds ? "+EV" : "−EV";
}

/** Chiave di uno spot di equity, uguale per spot con le stesse carte. */
export function spotKey(spot: EquitySpot): string {
  return `${spot.heroCards}|${spot.opponentCards}|${spot.board.join(" ")}`;
}

/**
 * SPR (stack-to-pot ratio) all'inizio di una strada: stack effettivo diviso
 * piatto. Lo stack effettivo è il minore tra quello dell'hero e il maggiore
 * degli avversari ancora in mano. null se il piatto è vuoto.
 */
export function stackToPot(heroStack: Cents, opponentStacks: Cents[], pot: Cents): number | null {
  if (pot <= 0) return null;
  return Math.min(heroStack, Math.max(0, ...opponentStacks)) / pot;
}

const euro = (c: Cents) => `€${Math.floor(c / 100)},${String(c % 100).padStart(2, "0")}`;
const STREET_NAME = { FLOP: "Flop", TURN: "Turn", RIVER: "River" } as const;
const POT_NAME = (from: string) =>
  from === "pot" ? "il piatto" : from === "main pot" ? "il piatto principale" : "il side pot";

/**
 * Passi del replay di una mano (SPEC §6.12): rilegge il testo originale con le
 * stesse espressioni del parser. Invarianti: a ogni passo
 * Σ stack + Σ puntate + piatto + rake = totale iniziale; all'ultimo passo ogni
 * stack = stack iniziale + netto. Funzione pura.
 */
export function buildReplay(hand: Hand): ReplayStep[] {
  const seats: SeatState[] = hand.players.map((p) => ({
    seat: p.seat,
    name: p.name,
    position: hand.positions[p.name],
    stack: p.stack,
    bet: 0,
    folded: false,
    allIn: false,
    cards: p.name === hand.heroName ? hand.heroCards : shownCards(hand, p.name),
    revealed: p.name === hand.heroName,
    won: 0,
  }));
  const byName = new Map(seats.map((s) => [s.name, s]));
  let phase: ReplayPhase = "SETUP";
  let board: string[] = [];
  let pot: Cents = 0;
  let rake: Cents = 0;
  const steps: ReplayStep[] = [];

  const snapshot = (text: string, actor?: string, decision?: HeroDecision) => {
    const step: ReplayStep = {
      phase, text, board: [...board], pot, rake,
      seats: seats.map((s) => ({ ...s })),
    };
    if (actor) step.actor = actor;
    if (decision) step.decision = decision;
    steps.push(step);
  };
  /** SPR della strada in corso, in attesa della prima decisione dell'hero. */
  let pendingSpr: number | null = null;
  /** Numeri della decisione, se `s` è l'hero: da chiamare prima di eseguire l'azione. */
  const decisionOf = (s: SeatState): HeroDecision | undefined => {
    if (!hand.heroName || s.name !== hand.heroName) return undefined;
    const bets = seats.reduce((a, x) => a + x.bet, 0);
    const maxBet = Math.max(...seats.map((x) => x.bet));
    const toCall = Math.max(0, Math.min(maxBet - s.bet, s.stack));
    const d: HeroDecision = { toCall, potOdds: potOdds(toCall, pot + bets) };
    if (pendingSpr !== null) {
      d.spr = pendingSpr;
      pendingSpr = null;
    }
    const opponents = seats.filter((x) => x !== s && !x.folded);
    const opp = opponents[0];
    if (opponents.length === 1 && opp?.cards && s.cards) {
      d.equitySpot = { heroCards: s.cards, opponentCards: opp.cards, board: [...board] };
    }
    return d;
  };
  /** Le puntate davanti ai posti vanno al centro. */
  const gatherBets = () => {
    for (const s of seats) {
      pot += s.bet;
      s.bet = 0;
      delete s.action;
    }
  };
  const put = (s: SeatState, amount: Cents) => {
    s.stack -= amount;
    s.bet += amount;
    if (s.stack <= 0) s.allIn = true;
  };

  snapshot(`${seats.length} giocatori al tavolo ${hand.table}, bottone al posto ${hand.buttonSeat}`);

  const lines = normalizeText(hand.raw).split("\n").map((l) => l.trimEnd());
  for (const line of lines.slice(2)) {
    const street = STREET_RE.exec(line);
    if (street) {
      const name = street[1];
      if (name === "HOLE CARDS") {
        phase = "PRE";
        continue;
      }
      if (name === "FLOP" || name === "TURN" || name === "RIVER") {
        gatherBets();
        phase = name;
        const cards = [...(street[2] ?? "").matchAll(/\[([^\]]+)\]/g)].flatMap((m) => (m[1] ?? "").split(" "));
        const fresh = cards.slice(board.length);
        board = cards;
        const hero = hand.heroName ? byName.get(hand.heroName) : undefined;
        pendingSpr = hero && !hero.folded
          ? stackToPot(hero.stack, seats.filter((x) => x !== hero && !x.folded).map((x) => x.stack), pot)
          : null;
        snapshot(`${STREET_NAME[name]}: ${fresh.join(" ")}`);
        continue;
      }
      if (name === "SHOW DOWN") {
        gatherBets();
        phase = "SHOWDOWN";
        const shown: string[] = [];
        for (const s of seats) {
          if (hand.showdown.includes(s.name) && s.cards) {
            s.revealed = true;
            shown.push(`${s.name} mostra ${s.cards}`);
          }
        }
        snapshot(`Showdown${shown.length ? `: ${shown.join(", ")}` : ""}`);
        continue;
      }
      break; // SUMMARY: fine delle azioni.
    }

    const blind = BLIND_RE.exec(line);
    if (blind) {
      const s = byName.get(blind[1] ?? "");
      if (!s) continue;
      const amount = toCents(blind[3] ?? "");
      if (blind[2] === "small & big blinds") {
        // La parte di small blind è morta: va direttamente al centro.
        const live = Math.min(amount, hand.bb);
        put(s, live);
        s.stack -= amount - live;
        pot += amount - live;
        s.action = `small e big blind ${euro(amount)}`;
        snapshot(`${s.name} posta small e big blind ${euro(amount)}`, s.name);
      } else {
        put(s, amount);
        const which = blind[2] === "small blind" ? "lo small blind" : "il big blind";
        s.action = blind[2] === "small blind" ? "small blind" : "big blind";
        snapshot(`${s.name} posta ${which} ${euro(amount)}`, s.name);
      }
      continue;
    }

    if (DEALT_RE.test(line)) {
      snapshot(hand.heroName && hand.heroCards ? `Carte distribuite: ${hand.heroName} ha ${hand.heroCards}` : "Carte distribuite");
      continue;
    }

    const fc = FOLD_CHECK_RE.exec(line);
    if (fc) {
      const s = byName.get(fc[1] ?? "");
      if (!s) continue;
      const decision = decisionOf(s);
      if (fc[2] === "folds") {
        s.folded = true;
        s.action = "fold";
        snapshot(`${s.name} fa fold`, s.name, decision);
      } else {
        s.action = "check";
        snapshot(`${s.name} fa check`, s.name, decision);
      }
      continue;
    }

    const cb = CALL_BET_RE.exec(line);
    if (cb) {
      const s = byName.get(cb[1] ?? "");
      if (!s) continue;
      const amount = toCents(cb[3] ?? "");
      const decision = decisionOf(s);
      put(s, amount);
      if (cb[4]) s.allIn = true;
      const verb = cb[2] === "calls" ? "chiama" : "punta";
      s.action = `${verb} ${euro(amount)}${s.allIn ? " (all-in)" : ""}`;
      snapshot(`${s.name} ${verb} ${euro(amount)}${cb[4] ? " ed è all-in" : ""}`, s.name, decision);
      continue;
    }

    const rs = RAISE_RE.exec(line);
    if (rs) {
      const s = byName.get(rs[1] ?? "");
      if (!s) continue;
      const to = toCents(rs[3] ?? "");
      const decision = decisionOf(s);
      put(s, to - s.bet);
      if (rs[4]) s.allIn = true;
      s.action = `rilancia a ${euro(to)}${s.allIn ? " (all-in)" : ""}`;
      snapshot(`${s.name} rilancia a ${euro(to)}${rs[4] ? " ed è all-in" : ""}`, s.name, decision);
      continue;
    }

    const unc = UNCALLED_RE.exec(line);
    if (unc) {
      const s = byName.get(unc[2] ?? "");
      if (!s) continue;
      const amount = toCents(unc[1] ?? "");
      const fromBet = Math.min(amount, s.bet);
      s.bet -= fromBet;
      pot -= amount - fromBet;
      s.stack += amount;
      if (s.stack > 0) s.allIn = false;
      snapshot(`${euro(amount)} non chiamati tornano a ${s.name}`, s.name);
      continue;
    }

    const col = COLLECTED_RE.exec(line);
    if (col) {
      const s = byName.get(col[1] ?? "");
      if (!s) continue;
      gatherBets(); // mano finita senza showdown: le puntate vanno al centro.
      const amount = toCents(col[2] ?? "");
      const from = /from (.+)$/.exec(line)?.[1] ?? "pot";
      pot -= amount;
      s.stack += amount;
      s.won += amount;
      s.action = `vince ${euro(amount)}`;
      snapshot(`${s.name} vince ${euro(amount)} (${POT_NAME(from)})`, s.name);
    }
  }

  // Fine: quello che resta al centro è il rake.
  gatherBets();
  rake += pot;
  pot = 0;
  phase = "END";
  for (const s of seats) delete s.action;
  const results = seats
    .filter((s) => (hand.net[s.name] ?? 0) !== 0)
    .map((s) => {
      const n = hand.net[s.name] ?? 0;
      return `${s.name} ${n > 0 ? "+" : "−"}${euro(Math.abs(n))}`;
    });
  snapshot(`Fine mano${results.length ? ` · ${results.join(", ")}` : ""}${rake ? ` · rake ${euro(rake)}` : ""}`);
  return steps;
}

/** Totale delle chips a un passo (deve restare uguale al totale iniziale). */
export function chipsInPlay(step: ReplayStep): Cents {
  return step.seats.reduce((a, s) => a + s.stack + s.bet, 0) + step.pot + step.rake;
}
