# Poker Session Tracker — specifiche

Webapp React che legge le hand history di PokerStars (cash game No Limit Hold'em), calcola risultati e statistiche e tiene un archivio degli avversari con etichette e note. Serve per l'analisi **dopo** la sessione: non è un HUD e non va usata mentre si gioca.

Questo file è il punto di partenza del repository: descrive cosa costruire, come leggere i dati, come calcolare ogni numero e con quali valori verificare che i calcoli siano giusti.

---

## 1. Obiettivi

1. **Importare** uno o più file di hand history trascinandoli nel browser.
2. **Calcolare** per ogni sessione: mani giocate, risultato netto, ricariche, stack finale, statistiche dell'hero.
3. **Mostrare** il risultato cumulato (grafico mano per mano), le statistiche complessive dell'hero confrontate con valori di riferimento, l'elenco delle sessioni.
4. **Archiviare gli avversari**: statistiche cumulate su tutte le sessioni, etichetta (profilo) e note modificabili.
5. **Esportare per l'analisi con Claude**: un riepilogo testuale della sessione e le mani scelte, nel formato originale, da incollare in chat.
6. **Backup**: esportare e reimportare tutti i dati in un file JSON.

Fuori dagli obiettivi (per ora): HUD in tempo reale, tornei, Omaha, altri siti, sincronizzazione tra dispositivi.

## 2. Principi

- **Local-first.** Tutto avviene nel browser. Nessuna chiamata di rete, nessun server, nessun dato inviato a terzi. Le hand history contengono i nomi di altri giocatori.
- **Installabile e offline (PWA).** Un service worker precarica tutti i file della build (script, stili, font, worker, icone): dopo la prima visita l'app si apre anche senza rete. Le uniche richieste sono quelle ai file dell'app stessa, allo stesso indirizzo, per vedere se c'è una versione nuova; i dati non escono dal browser. Dopo un deploy compare «Nuova versione disponibile» e l'app si ricarica solo se l'utente lo chiede.
- **Uso dopo la sessione.** PokerStars vieta l'assistenza in tempo reale; l'app non deve avere funzioni pensate per essere consultate durante una mano (nessun overlay, nessun consiglio sulla mano in corso).
- **Numeri verificabili.** Ogni statistica ha una definizione esatta (sezione 6) e dei valori di riferimento calcolati su file reali (sezione 11). Un cambiamento al parser che modifica quei valori è un bug finché non si dimostra il contrario.
- **Importi in centesimi interi.** Mai fare somme di denaro in virgola mobile: `€0.07` diventa `7`. Si converte in euro o in big blind solo per la visualizzazione.
- **Interfaccia in italiano, codice in inglese.**

## 3. Stack e struttura del repository

- **Vite + React + TypeScript** (versioni stabili correnti).
- **Vitest** per i test.
- **Dexie** (wrapper di IndexedDB) per la persistenza.
- Grafici in **SVG scritto a mano** (il grafico è uno solo e semplice; nessuna libreria di grafici).
- Nessun framework CSS obbligatorio: CSS modules o un solo foglio di stile con variabili.

```
poker-tracker/
├─ SPEC.md                    ← questo file
├─ README.md                  ← come avviare, testare, fare il build
├─ fixtures/                  ← hand history di test (vedi sezione 11; valutare .gitignore)
├─ src/
│  ├─ parser/
│  │  ├─ splitHands.ts        ← file → array di testi di mano
│  │  ├─ parseHand.ts         ← testo → oggetto Hand
│  │  ├─ money.ts             ← "€0.07" → 7 (centesimi)
│  │  └─ positions.ts
│  ├─ stats/
│  │  ├─ handStats.ts         ← contatori per giocatore di una singola mano
│  │  ├─ aggregate.ts         ← somma dei contatori
│  │  └─ sessions.ts          ← raggruppamento in sessioni, ricariche
│  ├─ labels/autoLabel.ts
│  ├─ db/                     ← schema Dexie, import, backup
│  ├─ export/claudeExport.ts
│  ├─ ui/                     ← componenti React
│  └─ main.tsx
└─ tests/                     ← test del parser e delle statistiche sulle fixture
```

## 4. Formato delle hand history (input)

### 4.1 File

- Testo UTF-8 **con BOM** (`EF BB BF`) e fine riga **CRLF**: togliere il BOM e normalizzare `\r\n` → `\n` prima di tutto.
- Un file contiene le mani di un tavolo; le mani sono separate da **due o più righe vuote**. Dividere con `/\n{3,}/` e scartare i blocchi vuoti; togliere le righe vuote iniziali e finali di ogni blocco.
- Nome tipico del file: `HH20261124_Thusnelda_VII_-__0_01-_0_02_-_EUR_No_Limit_Hold_em.txt`.
- Lo stesso hand ID può comparire in più file (reimportazioni): deduplicare per hand ID.

### 4.2 Esempio di mano

Nomi dei giocatori inventati (è la fixture `tests/fixtures/example.txt`).

```
PokerStars Hand #262800000001:  Hold'em No Limit (€0.01/€0.02 EUR) [ADM ID: TEST0000000000001] - 2026/11/25 12:16:12 CET [2026/11/25 6:16:12 ET]
Table 'Testtable I' 6-max Seat #5 is the button
Seat 1: AlphaOne (€0.85 in chips)
Seat 2: BetaTwo (€2 in chips)
Seat 3: HeroPlayer (€1.99 in chips)
Seat 4: GammaFour (€3.17 in chips)
Seat 5: DeltaFive (€1.77 in chips)
Seat 6: EpsSix (€2.06 in chips)
EpsSix: posts small blind €0.01
AlphaOne: posts big blind €0.02
*** HOLE CARDS ***
Dealt to HeroPlayer [Ad Kc]
BetaTwo: raises €0.03 to €0.05
HeroPlayer: raises €0.09 to €0.14
GammaFour: folds
DeltaFive: folds
EpsSix: folds
AlphaOne: calls €0.12
BetaTwo: folds
*** FLOP *** [Ts 5d 9s]
AlphaOne: checks
HeroPlayer: bets €0.16
AlphaOne: folds
Uncalled bet (€0.16) returned to HeroPlayer
HeroPlayer collected €0.32 from pot
HeroPlayer: doesn't show hand
*** SUMMARY ***
Total pot €0.34 | Rake €0.02
Board [Ts 5d 9s]
Seat 1: AlphaOne (big blind) folded on the Flop
Seat 2: BetaTwo folded before Flop
Seat 3: HeroPlayer collected (€0.32)
Seat 4: GammaFour folded before Flop (didn't bet)
Seat 5: DeltaFive (button) folded before Flop (didn't bet)
Seat 6: EpsSix (small blind) folded before Flop
```

Le righe dei seat possono avere uno spazio finale; le righe di azione anche (`folds `). Fare sempre `trimEnd()`.

### 4.3 Righe da riconoscere

I nomi dei giocatori **non contengono spazi** ma possono contenere caratteri come `/` (es. `Ab9//123`): usare `\S+` per il nome e mai `\w+`.

| Riga | Espressione | Uso |
|---|---|---|
| Intestazione | `^PokerStars Hand #(\d+):\s+Hold'em No Limit \(€([\d.]+)/€([\d.]+) EUR\).* - (\d{4}/\d{2}/\d{2} \d{1,2}:\d{2}:\d{2}) (\S+)` | ID, small/big blind, data e ora locale, fuso |
| Tavolo | `^Table '([^']+)' (\d+)-max Seat #(\d+) is the button` | nome tavolo, max giocatori, seat del bottone |
| Seat | `^Seat (\d+): (\S+) \(€([\d.]+) in chips\)(.*)$` | giocatore, stack iniziale; **escludere** se il resto contiene `is sitting out` |
| Blind | `^(\S+): posts (small blind\|big blind\|small & big blinds) €([\d.]+)` | contributo al piatto; definisce SB e BB |
| Carte hero | `^Dealt to (\S+) \[(.+?)\]` | carte dell'hero (il nome qui è anche l'hero) |
| Strada | `^\*\*\* (HOLE CARDS\|FLOP\|TURN\|RIVER\|SHOW DOWN\|SUMMARY) \*\*\*(.*)` | cambio di strada; board dal resto della riga |
| Fold / check | `^(\S+): (folds\|checks)` | azione |
| Call / bet | `^(\S+): (calls\|bets) €([\d.]+)( and is all-in)?` | azione e importo **aggiuntivo** |
| Raise | `^(\S+): raises €([\d.]+) to €([\d.]+)( and is all-in)?` | azione; l'importo che conta è il **totale** della strada (`to`) |
| Restituzione | `^Uncalled bet \(€([\d.]+)\) returned to (\S+)` | da sottrarre al contributo |
| Vincita | `^(\S+) collected €([\d.]+) from (pot\|main pot\|side pot(?:-\d+)?)` | può comparire più volte per lo stesso giocatore (side pot) |
| Showdown (riepilogo) | nella sezione SUMMARY: `^Seat \d+: (\S+).*?(showed\|mucked) \[` | il giocatore è arrivato allo showdown |
| Rake | `Rake €([\d.]+)` nella riga `Total pot` | rake della mano |

### 4.4 Righe da ignorare (ma che devono essere tollerate)

`sits out`, `has timed out`, `has timed out while disconnected`, `is disconnected`, `is connected`, `leaves the table`, `joins the table at seat #N`, `said, "..."`, `shows [..] (...)` e `mucks hand` nel corpo (lo showdown si legge dal riepilogo), `doesn't show hand`, `Board [...]`. Qualsiasi riga non riconosciuta va ignorata, **non** deve far fallire l'import; in modalità debug va contata e mostrata.

### 4.5 Varianti note da gestire

- Giocatori seduti ma fuori (`is sitting out`): non sono nella mano.
- Tavoli a meno di 6 giocatori, fino all'heads-up. In heads-up il bottone posta lo small blind (`(button) (small blind)` nel riepilogo).
- Side pot multipli (`Main pot`, `Side pot`, `Side pot-1`…).
- All-in con importo minore della puntata da chiamare.
- Il client italiano (PokerStars.it) può cambiare formato: le hand history devono essere salvate **in inglese**. Se una mano non ha l'intestazione attesa, scartarla e segnalarla.
- Da verificare quando capiteranno: tavoli Zoom, straddle, ante, `posts small & big blinds` (giocatore che rientra), cash-out a metà mano.

## 5. Modello dei dati

```ts
type Cents = number;                       // importi in centesimi interi
type Street = "PRE" | "FLOP" | "TURN" | "RIVER";
type Action = { street: Street; player: string; kind: "fold" | "check" | "call" | "bet" | "raise"; amount?: Cents; allIn?: boolean };

interface Hand {
  id: string;                              // "262817359906"
  table: string;                           // "Botolphia VII"
  maxSeats: number;                        // 6
  playedAt: string;                        // "2026-11-25T12:16:12" ora locale del sito
  sb: Cents; bb: Cents;                    // 1, 2
  buttonSeat: number;
  players: { seat: number; name: string; stack: Cents }[];   // solo chi è nella mano
  positions: Record<string, Position>;     // vedi 6.4
  heroName: string | null;                 // dalla riga "Dealt to"
  heroCards: string | null;                // "Ad Kc"
  board: string[];                         // ["Ts","5d","9s", ...]
  actions: Action[];
  net: Record<string, Cents>;              // risultato netto di ogni giocatore (6.2)
  sawFlop: boolean;
  showdown: string[];                      // giocatori arrivati allo showdown
  winners: string[];                       // giocatori con almeno un "collected"
  rake: Cents;
  raw: string;                             // testo originale, per l'export
}

interface Counters {                       // contatori grezzi, sommabili tra mani e sessioni
  hands: number; vpip: number; pfr: number; limp: number;
  threeBet: number; threeBetOpp: number; foldTo3Bet: number; foldTo3BetOpp: number;
  flops: number; wtsd: number; wsd: number;
  cbet: number; cbetOpp: number; aggr: number; calls: number;
  net: Cents;
}

interface Session { id: string; table: string; date: string; handIds: string[]; heroStart: Cents; heroEnd: Cents; rebuys: Cents; net: Cents; hero: Counters; summary?: string }
interface PlayerProfile { name: string; label?: Label; note?: string; claudeLabel?: Label; claudeNote?: string }
type Label = "Regular forte" | "Regular medio" | "Regular con leak" | "Roccia" | "Ibrido / bot" | "Fish" | "Balena";
```

Le statistiche degli avversari **non** si salvano: si ricalcolano dalle mani in archivio (sono poche migliaia, il calcolo è immediato). Si salvano solo i profili (etichetta e nota).

## 6. Algoritmi

### 6.1 Parsing

Una passata riga per riga con una variabile `street` corrente. Le azioni prima di `*** HOLE CARDS ***` sono solo i blind. Dopo `*** SHOW DOWN ***` non ci sono più azioni di gioco.

### 6.2 Risultato netto di ogni giocatore

Per ogni giocatore, mantenere `committedThisStreet` (azzerato a ogni cambio di strada) e `committedTotal`:

- `posts … €x` → `+x` su entrambi;
- `calls €x` / `bets €x` → `+x` su entrambi;
- `raises €a to €t` → aggiunta = `t − committedThisStreet`; poi `committedThisStreet = t`;
- `Uncalled bet (€x) returned to P` → `returned[P] += x`;
- `P collected €x from …` → `collected[P] += x` (sommare tutte le righe).

`net[P] = collected[P] + returned[P] − committedTotal[P]`.

Verifica di coerenza per ogni mano: la somma dei `net` di tutti i giocatori deve essere uguale a `−rake` (al centesimo). Se non lo è, la mano va segnalata.

### 6.3 Sessioni e ricariche

- **Sessione** = insieme delle mani dello stesso tavolo nello stesso giorno, ordinate per hand ID. Con il multi-tavolo ogni tavolo è una sessione separata.
- **Serata** = gruppo di sessioni giocate insieme:
  - le sessioni si ordinano per inizio (prima mano);
  - una sessione entra nella serata corrente se inizia entro **60 minuti** dalla fine della serata, cioè dall'ultima mano finora; altrimenti apre una serata nuova;
  - così rientrano i tavoli sovrapposti e le pause brevi, anche a cavallo della mezzanotte;
  - la data della serata è quella di inizio, e i suoi totali (mani, netto, ricariche, bb) sono la somma delle sessioni.
- Per l'hero, tra una mano e la successiva: `atteso = stack[i] + net[i]`. Se `stack[i+1] − atteso > 0` è una **ricarica** di quell'importo (tolleranza 0). Se è negativo, segnalare un'incoerenza.
- `heroEnd = stack[ultima] + net[ultima]`.
- Controllo: `heroEnd − heroStart − rebuys = Σ net` della sessione.

### 6.4 Posizioni

Non dedurle dal numero di seat (ci sono seat vuoti e giocatori seduti fuori). Procedura:

1. SB e BB dalle righe `posts small blind` / `posts big blind`. In heads-up il bottone è anche SB.
2. BTN = giocatore al `Seat #N is the button`.
3. Gli altri, andando a ritroso dal BTN in ordine di seat tra i giocatori presenti: CO, HJ, UTG.

Con 6 giocatori: UTG, HJ, CO, BTN, SB, BB. Con meno giocatori si tolgono prima UTG, poi HJ, poi CO.

### 6.5 Statistiche (definizioni esatte)

Le statistiche si calcolano per ogni giocatore presente nella mano. **Preflop** si considerano solo le azioni volontarie (non i blind). Durante la scansione delle azioni preflop si tiene `raises` = numero di rilanci già fatti prima dell'azione corrente, `lastRaiser` e `opener` (il primo a rilanciare).

| Contatore | Si incrementa quando |
|---|---|
| `hands` | il giocatore è nella mano |
| `vpip` | ha fatto almeno un `call` o un `raise` preflop |
| `pfr` | ha fatto almeno un `raise` preflop |
| `limp` | fa `call` quando `raises == 0` (compreso il SB che completa) |
| `threeBetOpp` | è la sua **prima** azione preflop, `raises == 1` e non è lui il `lastRaiser` |
| `threeBet` | nelle stesse condizioni di `threeBetOpp`, l'azione è `raise` |
| `foldTo3BetOpp` | è l'`opener`, `raises == 2` ed è la sua **seconda** azione preflop |
| `foldTo3Bet` | nelle stesse condizioni, l'azione è `fold` |
| `stealOpp` | è CO, BTN o SB, è la sua **prima** azione preflop e prima di lui hanno solo foldato (`raises == 0`, nessun `call`) |
| `steal` | nelle stesse condizioni, l'azione è `raise` |
| `foldToStealOpp` | è SB o BB, l'`opener` ha fatto `steal`, è la sua **prima** azione preflop e dopo lo steal nessuno ha fatto `call` o `raise` |
| `foldToSteal` | nelle stesse condizioni, l'azione è `fold` |
| `flops` | c'è stato il flop e non ha foldato preflop |
| `wtsd` | ha visto il flop ed è nell'elenco `showdown` |
| `wsd` | `wtsd` e ha vinto almeno una parte del piatto |
| `cbetOpp` | è l'ultimo rilanciatore preflop, ha visto il flop e **prima della sua prima azione al flop** nessuno ha puntato |
| `cbet` | nelle stesse condizioni, la sua prima azione al flop è `bet` |
| `foldCbetOpp` | dopo una `cbet`, è la sua **prima** azione al flop dopo la c-bet e la c-bet non è ancora stata rilanciata (conta anche chi aveva fatto check prima) |
| `foldCbet` | nelle stesse condizioni, l'azione è `fold` |
| `raiseCbet` | nelle stesse condizioni, l'azione è `raise` (check-raise o raise) |
| `cbetTurnOpp` | ha fatto `cbet`, nessuno l'ha rilanciata al flop, e **prima della sua prima azione al turn** nessuno ha puntato |
| `cbetTurn` | nelle stesse condizioni, la sua prima azione al turn è `bet` |
| `aggr` | ogni `bet` o `raise` dal flop in poi |
| `calls` | ogni `call` dal flop in poi |
| `net` | somma dei `net` delle mani |

Statistiche mostrate:

| Statistica | Formula | Riferimento (regular 6-max) |
|---|---|---|
| VPIP | `vpip / hands` | 22–27% |
| PFR | `pfr / hands` | 18–23% |
| 3-bet | `threeBet / threeBetOpp` | 5–9% |
| Fold contro 3-bet | `foldTo3Bet / foldTo3BetOpp` | 40–60% |
| Steal | `steal / stealOpp` | 30–40% |
| Fold contro steal | `foldToSteal / foldToStealOpp` | 60–75% |
| C-bet al flop | `cbet / cbetOpp` | 55–70% |
| C-bet al turn | `cbetTurn / cbetTurnOpp` | 45–55% |
| Fold contro c-bet | `foldCbet / foldCbetOpp` | 40–50% |
| Raise contro c-bet | `raiseCbet / foldCbetOpp` | 6–15% |
| WTSD | `wtsd / flops` | 25–30% |
| W$SD | `wsd / wtsd` | 50–55% |
| AF | `aggr / calls` | 2–3 |
| Risultato | `net` in € e in bb (`net / bb`) | — |
| bb/100 | `100 × (net / bb) / hands` | — |

Accanto a ogni percentuale mostrare il numero di casi se è sotto 20 («solo 8 casi»).

I riferimenti di steal e fold contro steal vengono dalle tabelle del solver (sezione 13): CO, BTN e SB rilanciano il 28%, il 40,5% e il 35% quando il piatto non è aperto (circa il 35% in media); il BB difende il 31,5–43% contro CO, BTN e SB (fold 57–68%) e il SB, che 3-betta o folda, folda di più.

### 6.6 Etichetta automatica (solo suggerimento)

Si usa solo se il giocatore non ha un'etichetta scelta dall'utente o importata da Claude:

- meno di 15 mani → nessuna («da osservare»);
- VPIP ≥ 55% → **Balena**;
- VPIP ≥ 35% e VPIP − PFR ≥ 10 punti → **Fish**;
- VPIP ≤ 15% → **Roccia**;
- altrimenti nessuna.

Sotto le 45 mani l'etichetta mostra un indicatore di campione piccolo.

Precedenza: etichetta dell'utente > etichetta di Claude > etichetta automatica.

L'etichetta automatica si ricalcola dalle mani in archivio, quindi cambia da sola dopo un import; quelle dell'utente e di Claude restano finché non si cambiano. Quando l'etichetta mostrata è dell'utente o di Claude e l'automatica è diversa (e non nulla), `effectiveLabel` la restituisce in `autoDiffers`, con il motivo in `autoReason` (per esempio «VPIP 40%, PFR 20% su 100 mani: VPIP almeno 35% e almeno 10 punti sopra il PFR.»). Un'automatica nulla non contraddice un'etichetta: nessun segnale.

### 6.7 Statistiche per posizione

Vale per qualsiasi giocatore, hero o avversario. Per ogni mano del giocatore si prende la sua posizione (6.4) e si sommano i contatori della mano (6.5) nella riga di quella posizione. Il risultato in bb si somma mano per mano (`net / bb` di ciascuna mano): `net` è noto per tutti i giocatori, anche quando le loro carte non lo sono. Colonne: mani, VPIP, PFR, 3-bet, risultato in bb e bb/100, tutte calcolabili senza le carte del giocatore. Ordine delle righe: UTG, HJ, CO, BTN, SB, BB; le posizioni senza mani non compaiono. La somma delle righe è uguale ai totali del giocatore.

### 6.8 Risultati per mano iniziale

Le carte dell'hero (`Dealt to`) si riducono a una delle 169 classi: coppia (`QQ`), suited (`AKs`) o offsuit (`AKo`), con il rango più alto per primo. Per ogni classe: numero di mani, mani VPIP e risultato in bb sommato mano per mano. Griglia 13×13 con ranghi da A a 2: coppie in diagonale, suited sopra, offsuit sotto. La somma della griglia è uguale al totale delle mani con carte note.

### 6.9 Linee showdown / senza showdown

Il grafico cumulato (in bb, mano per mano, sessioni nell'ordine dell'elenco) ha tre linee:
- **totale**;
- **showdown**: mani in cui l'hero è nell'elenco `showdown` (6.1, dal riepilogo `showed` / `mucked`);
- **senza showdown**: tutte le altre, compresi i piatti vinti senza mostrare.

A ogni mano: totale = showdown + senza showdown.

Sull'asse x, all'inizio della prima sessione di ogni giorno (contando solo le sessioni con mani dell'hero), una tacca e la data breve («24/11»). Una data troppo vicina all'ultima scritta (meno di 44 unità del viewBox) o all'indicazione «N mani» a destra non si scrive; la tacca resta. L'etichetta «bb» sta sotto i valori dell'asse y.

**Selezione nel grafico.**
- Un tratto è un intervallo di indici della serie (mani dell'hero nell'ordine del grafico), estremi inclusi.
- I suoi bb sono la differenza dei cumulati, cioè il valore all'ultimo indice meno quello prima del primo, separatamente per totale, showdown e senza showdown.
- Con un clic, cioè uno spostamento del puntatore di al massimo 5 px, si seleziona la sessione che contiene la mano; le sessioni senza mani dell'hero si ignorano.
- La somma dei tratti delle sessioni è uguale al totale.

**Selezione applicata al Riepilogo.** Con «Applica al riepilogo» tutto il Riepilogo tranne il grafico si calcola sulle sole mani del tratto:
- una sessione tutta dentro il tratto resta quella originale; una toccata solo in parte si ricostruisce con le sole mani dell'hero nel tratto, con lo stesso calcolo di 6.3. Contatori, risultato in € e ricariche tra mani del tratto restano quindi coerenti, e «Sessioni» conta le sessioni toccate;
- il risultato in bb e il bb/100 vengono dal cumulato del tratto, ripartito da zero; l'all-in EV usa le equity già calcolate per tutto il grafico, limitate agli spot del tratto;
- il grafico resta sulle sessioni del filtro (6.10), altrimenti il tratto non si potrebbe cambiare.

### 6.10 Filtri per periodo e stake

Il filtro si applica alle **sessioni**: una sessione è un solo tavolo, un solo giorno e un solo stake, così ricariche e stack restano coerenti. Tutto ciò che il Riepilogo e l'elenco delle sessioni calcolano deriva dalle sessioni filtrate.
- **Periodo**: tutto; oggi (data locale del browser; si aggiorna da solo al cambio di giorno); ultimi 7 giorni (oggi e i 6 precedenti); ultimi 30 giorni; intervallo personalizzato. Per «oggi» c'è anche un pulsante rapido. Gli estremi sono inclusi e si confronta la data della sessione (ora locale del sito).
- **Stake**: `€sb/€bb` della prima mano della sessione.

Il filtro resta salvato in `settings` (chiave `filters`). Il bb/100 si calcola dal risultato in bb sommato mano per mano, così è corretto anche con stake diversi.

### 6.11 All-in EV

**Spot.** Una mano è uno spot di all-in se:
- l'hero arriva allo showdown con **esattamente un avversario**;
- le carte di entrambi sono note (`Dealt to` e `showed` / `mucked` nel riepilogo);
- almeno un'azione è all-in;
- l'ultima azione di gioco avviene **prima del river**.

**Calcolo.**
- **Equity:** esatta, enumerando tutte le carte mancanti al board a partire da quelle note alla strada dell'ultima azione (0 preflop, 3 al flop, 4 al turn); il pareggio vale metà.
- **Risultato atteso** dell'hero: `equity × (piatto − rake) − investito`, dove `investito` è al netto delle restituzioni.
- **Linea «all-in EV»:** come il totale (6.9), ma ogni spot conta con il risultato atteso invece di quello reale.
- **«Fortuna»:** reale − atteso, sommato sugli spot.

**Limiti.**
- Gli all-in prima del river con più di due giocatori allo showdown restano con il risultato reale e sono contati a parte.
- Se dopo l'all-in dell'hero altri giocatori continuano a puntare e poi uno folda, l'equity si calcola alla strada dell'ultima azione: è un'approssimazione.

**Valutatore.** Le mani a 7 carte sono verificate contro un valutatore di riferimento (migliore delle 21 mani da 5) su 20.000 coppie casuali. Il calcolo gira in un Web Worker: un all-in preflop richiede 1.712.304 board.

### 6.12 Replay della mano

Il replay rilegge il testo originale con le stesse espressioni del parser (4.3) e produce un passo per ogni evento:
1. giocatori seduti;
2. un passo per ogni blind;
3. carte distribuite;
4. un passo per ogni azione (un rilancio «a X» mette `X − puntata già davanti`);
5. a ogni cambio di strada le puntate vanno al centro e si scopre il board;
6. puntata non chiamata restituita;
7. showdown, con le carte di chi è nell'elenco `showdown`;
8. un passo per ogni `collected`;
9. passo finale con i risultati.

Le carte degli avversari note dal riepilogo restano coperte fino allo showdown, salvo l'interruttore «Mostra tutte le carte».

**Decisioni dell'hero.** Ai passi in cui l'hero fa fold, check, call, bet o raise (i blind no), sotto la descrizione compare una riga con i numeri calcolati sullo stato **prima** della sua azione, es. «Da chiamare €0,12 · pot odds 25% · equity 38% (+EV) · SPR 4,2». Ogni sigla ha il suo tooltip nel glossario.
- **Da chiamare:** puntata più alta − puntata dell'hero, al massimo il suo stack. Con 0 (può fare check) non compaiono né da chiamare né pot odds.
- **Pot odds:** `da chiamare / (piatto + puntate + da chiamare)`.
- **SPR:** `stack effettivo / piatto` all'inizio della strada, dal flop, mostrato alla prima decisione dell'hero in quella strada. Stack effettivo: il minore tra lo stack dell'hero e il maggiore degli avversari ancora in mano.
- **Equity:** solo se resta **un solo avversario** e le sue carte sono note (mostrate allo showdown); esatta come in 6.11, con il board noto a quel passo. Dal flop si calcola subito; preflop (1.712.304 board) nel Web Worker dell'all-in EV, con «in calcolo…» nel frattempo. Con qualcosa da chiamare si aggiunge **+EV** se `equity ≥ pot odds`, altrimenti **−EV** (solo pot odds dirette, senza implied odds).

**Invarianti** (testati su tutte le mani delle fixture):
- a ogni passo, `Σ stack + Σ puntate + piatto + rake prelevato` = totale iniziale;
- all'ultimo passo il piatto è 0, il rake è quello della mano e ogni stack = stack iniziale + netto.

### 6.13 Risultato testa a testa

Una mano è **giocata contro X** se l'hero e X sono entrambi VPIP (6.5): hanno messo soldi volontariamente nel piatto preflop. I blind da soli non bastano, un rilancio seguito da fold sì.

Per ogni avversario X:
- **mani**: le mani giocate contro X;
- **risultato**: somma del netto dell'hero (6.2) in quelle mani, in bb sommati mano per mano;
- **showdown**: quelle in cui hero e X sono entrambi nell'elenco `showdown` (6.1), con il loro risultato in bb;
- **multiway**: quelle con più di due giocatori VPIP.

Nei piatti multiway conta tutto il netto dell'hero, anche la parte vinta o persa contro altri giocatori: il risultato non è attribuibile solo a X, e l'interfaccia lo dice nel tooltip e sotto il riquadro. La stessa mano può contare per più avversari.

Nella lista Avversari la colonna «Tuo risultato» è ordinabile dal migliore al peggiore; chi non ha mani contro l'hero mostra «—» e va in fondo.

Le stesse mani si aprono nella lista Mani con il filtro «contro» (`#/mani?contro=<nome>`): dal valore «Tuo risultato» della lista Avversari e dal link «Vedi le N mani» del riquadro «Contro di te». La lista rispetta i filtri di periodo e stake (6.10), il riquadro no: con un filtro attivo le mani nella lista possono essere meno.

### 6.14 Calendario e settimane

Funzioni pure in `src/stats/calendar.ts`, sulle sessioni filtrate (6.10):
- **`byDay`**: un giorno per ogni data di sessione (`Session.date`, ora locale del sito, quindi una serata oltre la mezzanotte cade su due giorni), con sessioni, mani dell'hero, netto in euro e in bb (somma delle sessioni, ognuna con il suo bb).
- **`byWeek`**: raggruppa i giorni per **settimana ISO 8601** (da lunedì a domenica; la settimana 1 è quella con il primo giovedì dell'anno), con anno ISO, lunedì e domenica, giorni giocati, mani, netto e **bb/100** (`100 × bb / mani`, nullo senza mani). A cavallo di capodanno l'anno ISO può differire da quello civile: il 31/12/2024 è nella 2025-W01, l'1/1/2027 nella 2026-W53.
- Le date `YYYY-MM-DD` si trattano come giorni di calendario (aritmetica in UTC), così il fuso del browser non sposta i giorni.

### 6.15 Deviazioni dal solver

Funzioni pure in `src/stats/preflopDecisions.ts`, che usano le tabelle del modulo preflop (sezione 13) tramite `chartFor`, `catOfHand`, `freqOf`, `catLabel` e la classe della mano di `handClass` (6.8).

**Spot riconosciuti** (`preflopSpots(hand, hero)`): solo quelli con una tabella da solver. Si guardano le azioni preflop (i blind non sono azioni) prima della decisione dell'hero:
- **apertura** (tabella «Apertura» della posizione): prima dell'hero solo fold e l'hero non è il BB. Su un tavolo corto vale lo stesso, perché le posizioni mancanti sono quelle che avrebbero foldato (6.4);
- **BB contro il limp del SB** (tabella `BB_LIMP`): prima dell'hero solo fold e il call del SB;
- **contro un rilancio** (tabella `<hero>_<rilanciatore>`): prima dell'hero un solo rilancio e nessun call (niente limp né cold call), il rilanciatore è tra i `FACING_OPENERS` della posizione dell'hero. Conta la prima azione dell'hero;
- **SB contro la 3-bet del BB** (tabella `SB_BB` di «Reazione a una 3-bet»): il SB apre con un rilancio, il BB rilancia e tocca di nuovo al SB. Conta la seconda azione del SB; la stessa mano ha anche lo spot di apertura.

Esclusi: le tabelle che non vengono da un solver (le altre reazioni a una 3-bet, 4-bet, squeeze), la posizione `EP`, le mani senza le carte dell'hero, il BB che non deve agire. La dimensione dei rilanci non si controlla.

**Decisione** (`preflopDecisions(hand, hero)`, una per spot): azione dell'hero (`raise`, `call`, `check`, `fold`; una puntata preflop vale come rilancio) e frequenza con cui la tabella la gioca con quella mano:
- mano pura: 100% per l'azione della sua categoria (rilancio/3-bet/4-bet, call o limp, check, fold), 0% per le altre;
- mano mista: `r` per il rilancio, `l` per il call o il limp, il resto (`100 − r − l`) per il fold, o per il check nella tabella del BB contro il limp.

Esito: **in linea** se la frequenza è 100%, **deviazione** se è 0%, **mista** altrimenti. L'esito di una mano (`decisionOutcomeOfHand`) è il peggiore delle sue decisioni.

**Riepilogo** (`summarizeDecisions(hands, hero)`): per tipo di spot e posizione dell'hero, decisioni, in linea, miste e deviazioni, nell'ordine apertura, BB contro limp, contro un rilancio, SB contro 3-bet, e da UTG a BB.

**Per settimana** (`decisionsByWeek(hands, hero)`): le stesse quattro quantità per settimana ISO (6.14), dalla più vecchia. La data è quella della mano, come per le sessioni; ogni decisione conta una volta, quindi la mano del SB con apertura e 3-bet ne vale due.

### 6.16 Situazione preflop e risultato

La **situazione preflop** dell'hero (`preflopSituation(hand, hero)`, in `src/stats/situations.ts`) dipende da cosa è successo prima della sua **prima** azione preflop:

| Situazione | Prima dell'hero | URL |
|---|---|---|
| Piatto non aperto | solo fold | `non-aperto` |
| Dopo un limp | uno o più `call`, nessun `raise` | `limp` |
| Contro un rilancio | un `raise` | `rilancio` |
| Contro 3-bet o più | due o più `raise` | `3bet` |

Se l'hero non ha azioni preflop (il walk del BB, quando tutti foldano) la situazione è `null` e la mano non entra nel riquadro. Vale tutta la mano: l'hero che apre e poi affronta una 3-bet resta in «piatto non aperto».

**Riepilogo** (`resultsBySituation(hands, hero)`): per situazione e posizione dell'hero, mani, risultato in bb (`net / bb` di ogni mano) e bb/100, dal risultato peggiore. La somma dei risultati è il risultato dell'hero meno i walk.

### 6.17 Affidabilità del bb/100

Funzioni pure in `src/stats/variance.ts`, sui risultati in bb di ogni mano dell'hero (`net / bb`, le differenze successive della serie «Totale» del grafico, 6.9), quindi rispettano i filtri di periodo e stake (6.10). Con `n` mani, media `m` e deviazione standard campionaria `s` (divisore `n − 1`):

- **bb/100** = `100 × m`;
- **deviazione standard** in bb/100 = `10 × s` (`s × √100`);
- **errore standard** del bb/100 = `100 × s / √n`;
- **intervallo al 95%** = bb/100 ± `1,96 × errore standard` (quantile esatto `1,959963984540054`);
- **probabilità di essere vincente** = `Φ(bb/100 / errore standard)`, con `Φ` la funzione di ripartizione della normale standard (approssimazione di Abramowitz-Stegun 7.1.26); con errore standard 0 vale 1, 0 o ½ secondo il segno;
- **mani per un intervallo di ±M bb/100** = `⌈(1,96 × 100 × s / M)²⌉`, mostrato con M = 5 e arrotondato a due cifre significative («circa 190.000 mani»).

Con meno di 2 mani non c'è stima; il riquadro la mostra da 100 mani in su, perché sotto la deviazione standard è troppo instabile. Le mani sono trattate come indipendenti e il risultato come normale: è l'approssimazione usata dai calcolatori di varianza.

### 6.18 Rake pagato

Funzioni pure in `src/stats/rake.ts`. Il rake di un piatto lo paga **chi lo vince**: senza rake quei soldi sarebbero andati a lui, quindi il risultato senza rake è esattamente il risultato reale più il rake pagato.

- **Quote** (`rakeShares(hand)`): incasso di ogni giocatore = `net + invested`; chi ha incassato qualcosa paga `rake × incasso / Σ incassi`, in centesimi interi con il metodo dei resti maggiori (prima la parte intera, poi un centesimo a testa ai resti più grandi; a parità, a chi viene prima in `winners`). La somma delle quote è il rake della mano; senza incassi o senza rake non ci sono quote.
- **Totale dell'hero** (`heroRake(hands, hero)`): mani in cui è seduto, rake pagato in centesimi, in bb sommati mano per mano (`quota / bb`) e piatti in cui ha pagato rake.

Il riquadro del Riepilogo usa le mani delle sessioni filtrate (6.10): rake pagato in euro, in bb e in bb/100 (`100 × bb / mani`); risultato senza rake in euro (`net + rake`), in bb e in bb/100; se il risultato senza rake è positivo, la quota che va in rake (`rake in bb / risultato senza rake in bb`), oppure, se il risultato reale non è positivo, «Senza il rake saresti in attivo».

### 6.19 Risultato per tipo di avversario

Funzioni pure in `src/stats/opponentTypes.ts`, con l'etichetta **effettiva di oggi** di ogni avversario (6.6: utente > Claude > automatica, calcolata su tutte le mani in archivio), non quella che aveva al momento della mano.

- **Per etichetta** (`resultsByOpponentLabel`): per ogni etichetta, le mani in cui l'hero e almeno un avversario con quell'etichetta sono VPIP (come in 6.13), con risultato dell'hero in bb (sommato mano per mano) e bb/100. Una mano multiway conta una volta per ogni etichetta presente tra gli avversari VPIP, quindi la somma delle righe può superare le mani giocate. Ordine delle etichette (sezione 5), poi «senza etichetta»; solo le righe con mani.
- **Per fish al tavolo** (`resultsByFishCount`): tutte le mani dell'hero, divise per il numero di avversari **seduti nella mano** (non solo VPIP) con etichetta Fish o Balena: 0, 1, 2, 3 o più. La somma delle righe è il risultato dell'hero.

### 6.20 Tipo di piatto e c-bet per contesto

Funzioni pure in `src/stats/potTypes.ts`. Si calcolano dalle mani (con `handStats`, 6.5): nessun contatore nuovo nelle sessioni salvate.

- **Tipo di piatto** (`potType`), dal numero di `raise` preflop di tutti i giocatori: 0 con almeno un `call` → **limpato**; 1 → **un rilancio**; 2 → **3-bet**; 3 o più → **4-bet o più**. Il walk (nessun rilancio, nessun call) non ha tipo.
- **Giocatori al flop** (`flopPlayers`): se c'è il flop, i giocatori della mano che non hanno foldato preflop (compresi quelli all-in).
- **Posizione al flop** (`flopPosition`): **in posizione** se il giocatore parla per ultimo dopo il flop tra chi l'ha visto, nell'ordine SB, BB, EP, UTG, HJ, CO, BTN (in heads-up il BTN è anche SB e parla per ultimo); altrimenti **fuori posizione**; nessuna se non ha visto il flop. Nei piatti multiway «in posizione» vuol dire ultimo di tutti.
- **C-bet per contesto** (`cbetByContext`): per tipo di piatto (un rilancio, 3-bet, 4-bet o più) e posizione al flop, la somma dei contatori di 6.5 delle mani in cui il giocatore ha visto il flop: `flops`, `cbet`/`cbetOpp`, `cbetTurn`/`cbetTurnOpp`, `foldCbet`/`raiseCbet`/`foldCbetOpp`. Le righe di un rilancio e 3-bet ci sono sempre; quelle 4-bet solo se c'è almeno un flop. Nei piatti limpati non c'è c-bet, quindi la somma delle righe dà i contatori c-bet complessivi.
- **Segnale** (`oopCbetNotLower`): per un tipo di piatto, la c-bet fuori posizione è **maggiore o uguale** a quella in posizione, con almeno 20 occasioni in entrambe. La voce di teoria «C-bet» (HUD) lo indica come segno di una strategia che non si adatta allo spot.

## 7. Persistenza

Database IndexedDB tramite Dexie, nome `poker-tracker`, versione 5:

| Tabella | Chiave | Contenuto |
|---|---|---|
| `hands` | `id` | oggetto `Hand` completo, compreso `raw` |
| `sessions` | `id` (`table + data`) | oggetto `Session` |
| `profiles` | `name` | etichetta e nota dell'utente, etichetta e nota di Claude |
| `settings` | `key` | `heroName`, `theme` (tema: `auto`, `dark`, `light`), preferenze di visualizzazione |
| `handNotes` | `handId` | segnalibri di studio (tag: «Da rivedere», «Errore», «Cooler», «Bluff», «Ben giocata») e nota libera di una mano; aggiunta nella versione 2 del database, senza migrazione dei dati esistenti |
| `study` | `topicId` | stato di studio (`todo`, `studying`, `clear`) e nota di un argomento della teoria (sezione 15.4); aggiunta nella versione 3, senza migrazione |

- **Versione 4**: nessuna tabella nuova. I contatori dell'hero in `sessions` hanno i campi postflop di 6.5, quindi l'aggiornamento ricalcola ogni sessione dalle sue mani (conservando il riepilogo). Anche il restore di un backup in modalità «sostituisci» ricalcola le sessioni, come l'unione; e un campo assente nei contatori salvati vale 0.
- **Versione 5**: come la 4, per i contatori di steal e fold contro steal (6.5); l'aggiornamento ricalcola di nuovo le sessioni dalle mani.
- **Import idempotente**: reimportare lo stesso file non cambia nulla (dedup per hand ID, sessioni ricalcolate).
- **Backup**: esporta un JSON `{ version, exportedAt, hands, sessions, profiles, settings, handNotes, study }` (versione 3; i backup versione 1 e 2, senza `handNotes` o `study`, si importano ancora; nell'unione vince la nota più recente e, per lo stato di studio, quello attuale); l'import del backup sostituisce o unisce (chiedere all'utente).
- Avviso nell'interfaccia: i dati restano solo in questo browser; fare il backup periodicamente.
- Se lo spazio lo richiedesse in futuro, `raw` si può comprimere; non serve per ora (una mano occupa circa 1–2 KB).

## 8. Interfaccia

Stile coerente con l'app di studio esistente: tema scuro, testi color carta.

```
--ink: #14181C;  --ink-soft: #1C2229;  --paper: #F1E8D6;  --paper-dim: #E4D9C0;
--gold: #C9A24B; --red: #B5534F;       --clear: #6FA386;  --pine: #3E6353;  --muted: #8A8375;
font: Fraunces (titoli), Inter (testo), IBM Plex Mono (numeri)
```

Tema chiaro opzionale (Impostazioni → «Tema»: automatico (sistema) / scuro / chiaro; predefinito automatico). Usa gli stessi nomi di variabile con valori invertiti, in `:root[data-theme="light"]` di `src/ui/theme.css`: `--ink` è il fondo chiaro, `--paper` il testo scuro. La scelta sta in `settings` (chiave `theme`, quindi entra nel backup) e una copia in `localStorage` permette a uno script in `index.html` di applicarla prima del primo disegno, senza lampo; in automatico il tema segue il sistema anche mentre l'app è aperta. Le carte e il panno del replayer restano uguali nei due temi. Un test verifica il contrasto di entrambi i temi: almeno 4,5:1 per il testo sui fondi, 3:1 per le linee del grafico.

Carte: mazzo a quattro colori, ogni carta su un piccolo fondo chiaro con rango e simbolo del seme (♥ cuori rosso, ♦ quadri blu, ♣ fiori verde, ♠ picche nero; il 10 si mostra «10»). Ogni colore ha contrasto almeno 4,5:1 sul fondo della carta e i lettori di schermo leggono il nome per esteso («asso di cuori»).

Colori delle etichette: Regular forte `#B5534F`, Regular medio `#C98A3A`, Regular con leak `#C9A24B`, Roccia `#6C8FB8`, Ibrido / bot `#8A8375`, Fish `#6FA386`, Balena `#3E6353`.

Schermate:

1. **Import** — area di trascinamento file + pulsante «Scegli file». Dopo l'import: mani lette, nuove, duplicate, scartate (con motivo).
2. **Riepilogo**:
   - sessioni, mani, risultato (bb ed €), bb/100;
   - grafico del risultato cumulato in bb mano per mano, con linee verticali tra le sessioni. Un clic sul trattino colorato di una voce della legenda nasconde o rimostra quella linea: la scala verticale segue le linee visibili, l'ultima visibile non si può nascondere e la scelta resta salvata in `settings` (chiave `chartHidden`). Trascinando sul grafico si seleziona un tratto, cliccando una sessione; si può fare anche da tastiera, con i campi «dalla mano / alla mano» e i pulsanti «‹ Sessione precedente» e «Sessione successiva ›». Hanno un tooltip esplicativo, accanto c'è l'indicazione «sessione k di N», e risultano disattivati (restando raggiungibili con Tab, con il motivo nel tooltip) quando in quella direzione non c'è un'altra sessione, ad esempio con un filtro che ne lascia una sola. Sotto compaiono il riepilogo del tratto e l'elenco delle sue mani, che si aprono nel replayer; la pagina non scorre da sola, e la selezione si toglie con un clic fuori dal grafico e dal pannello, con Esc o cambiando i filtri. La selezione sta nell'URL (`#/?sel=115-190`, più l'impronta del filtro `f` se un filtro è attivo): aprendo una mano e tornando indietro si ricostruisce, e la pagina riprende la posizione di scorrimento; una selezione fatta con un filtro diverso viene ignorata;
   - nel pannello della selezione, «Applica al riepilogo» limita tutto il Riepilogo al tratto (6.9; nell'URL `applica=1`). Sotto la barra dei filtri compare «Riepilogo limitato a: <tavolo · data della sessione, o mani a–b> (N mani)» con «✕ Togli». Con la selezione applicata un clic fuori o Esc non la tolgono: la limitazione si toglie con «✕ Togli», «Togli dal riepilogo», «Azzera selezione» o cambiando i filtri. Trascinando o cliccando un'altra sessione la limitazione passa al nuovo tratto. La lista Mani non conosce il tratto, quindi i numeri dei riquadri che la aprono diventano testo semplice, con una nota;
   - riquadro «Quanto è affidabile il bb/100» (6.17): bb/100 con l'intervallo al 95%, una barra con l'intervallo, lo zero e il valore stimato, la deviazione standard in bb/100, la probabilità di essere vincente e le mani necessarie per un intervallo di ±5 bb/100. Sotto le 100 mani: «Servono almeno 100 mani per stimare la varianza»;
   - riquadro «Rake» (6.18): rake pagato (€, bb, bb/100, piatti), risultato senza rake (€, bb, bb/100), quota delle vincite che va in rake e link alla voce di teoria «Rake»;
   - riquadro «Le tue statistiche» con i valori fuori riferimento evidenziati e, sotto ciascuno, i link alle voci di teoria (15.7). Sotto, con almeno due settimane, la tabella «Per settimana» (6.14): settimana ISO dalla più recente, dal–al, mani, bb/100, VPIP, PFR, 3-bet, Steal, C-bet, WTSD, W$SD. I valori fuori riferimento sono in rosso con una freccia (↑ troppo alto, ↓ troppo basso), tranne quelli con meno di 20 casi, che mostrano il numero di casi tra parentesi. I contatori sono la somma di `Session.hero` delle sessioni della settimana, quindi la tabella rispetta i filtri di periodo e stake;
   - riquadro «C-bet per tipo di piatto» (6.20): righe piatto × posizione al flop, con flop visti, c-bet al flop e al turn, fold e raise contro c-bet (casi tra parentesi sotto i 20). Con il segnale, la c-bet fuori posizione è in rosso con «non più bassa che in posizione». I flop visti aprono la lista Mani (`#/mani?piatto=3bet&flop=oop`). Sotto, i link alle voci di teoria sulla c-bet. Rispetta i filtri di periodo e stake;
   - riquadro «Contro chi vinci» (6.19): tabella «Per etichetta dell'avversario» (pallino del colore dell'etichetta e link alla sua voce Table Score, 15.7) e tabella «Per fish al tavolo» («Nessuno», 1, 2, «3 o più»), con mani, risultato in bb e bb/100; sotto le 20 mani «solo N mani». Rispetta i filtri di periodo e stake;
   - riquadro «Preflop contro il solver» (6.15): per spot e posizione, decisioni, in linea, miste e deviazioni (con la quota). Rispetta i filtri di periodo e stake; ogni conteggio apre la lista Mani con posizione, spot ed esito (`#/mani?pos=HJ&spot=apertura&preflop=deviazioni`). Sotto, con almeno due settimane, la tabella «Per settimana»: settimana ISO, dal–al, decisioni, deviazioni e miste con la loro quota, per vedere se le deviazioni calano.
   - riquadro «Dove vinci e dove perdi» (6.16): per situazione preflop e posizione, mani, risultato in bb e bb/100, dal peggiore; sotto le 20 mani «solo N mani». Rispetta i filtri di periodo e stake; il numero di mani apre la lista Mani con posizione e situazione (`#/mani?pos=BB&situazione=rilancio`).
3. **Sessioni** — elenco dalla più recente: data, tavolo, mani, risultato, ricariche. Tre viste, con la scelta salvata in `settings` (chiave `sessionsView`): «Per tavolo», «Per serata» (6.3) e **«Calendario»** (6.14):
   - griglia del mese da lunedì a domenica, con i giorni giocati colorati per risultato in bb (verde vinto, rosso perso, neutro in pari), il risultato del giorno nella casella, oggi bordato e le frecce «‹ / ›» per cambiare mese; in testa i giorni giocati e il risultato del mese;
   - senza indicazioni si apre sul mese dell'ultima sessione filtrata;
   - un clic su un giorno giocato lo seleziona e mostra le sue sessioni sotto la griglia; un secondo clic, «Togli il giorno» o il cambio di mese tolgono la selezione;
   - tabella «Per settimana» dalla più recente: settimana ISO, dal–al, giorni, mani, risultato in bb ed euro, bb/100; la settimana del giorno selezionato è evidenziata;
   - mese e giorno stanno nell'URL (`#/sessioni?mese=2026-11&giorno=2026-11-24`): aprendo una sessione e tornando indietro la vista si ricostruisce.

   Dettaglio sessione: statistiche dell'hero nella sessione, **le 10 mani con il piatto più grande in cui l'hero ha messo soldi** (posizione, carte, risultato), nota libera, selezione delle mani da esportare; sezione «Al tavolo» con gli avversari della sessione (mani e VPIP/PFR nella sessione, etichetta calcolata su tutte le mani, link al profilo), dal più presente.
4. **Avversari** — ricerca per nome o etichetta, ordinamento per mani / VPIP / tuo risultato / ultima sessione; riga con nome, mani, VPIP/PFR, tuo risultato contro di lui (6.13), etichetta, con «auto: <etichetta>» quando l'automatica è diversa (6.6; il tooltip ne spiega il motivo). Dettaglio: tutte le statistiche, tabella «Per posizione» (6.7) su tutte le sue mani, riquadro «Contro di te» (6.13), sessioni in cui è comparso, mani mostrate allo showdown, nota di Claude, etichetta e nota modificabili.
5. **Mani**: elenco di tutte le mani dell'hero.
   - Rispetta i filtri di periodo e stake.
   - Filtri propri: posizione; tipo (arrivate allo showdown, con un all-in in cui l'hero non ha foldato, VPIP); risultato (vinte o perse); carte, a testo libero («AK» = AKs e AKo, «AKs», «QQ», maiuscole e ordine indifferenti); preflop (6.15: spot da solver, deviazioni, miste, in linea; conta l'esito peggiore della mano) e tipo di spot. Nell'URL: `preflop=solver|deviazioni|miste|in-linea`, `spot=apertura|limp|rilancio|3bet`. Situazione preflop (6.16): `situazione=non-aperto|limp|rilancio|3bet`. Tipo di piatto (6.20): `piatto=limp|un-rilancio|3bet|4bet`; posizione dell'hero al flop: `flop=ip|oop` (solo le mani in cui l'ha visto). Avversario (6.13): `contro=<nome>`, mostrato sopra i filtri come «Contro: <nome> ✕».
   - Ordinamento: più recenti, piatto più grande (in bb), perdite o vincite maggiori.
   - Paginazione da 50.
   - I filtri restano nell'URL. Cliccando una riga si apre la mano e, da lì, «mano precedente / successiva» segue la stessa lista.
6. **Mano**: sopra il replayer, per ogni decisione in uno spot da solver (6.15), una riga del tipo «Tabella (HJ, apertura): rilancia 48% · tu: fold → mista» con il link «Vedi la griglia», che apre la schermata Preflop su quello scenario e su quella mano. Sotto il replayer, i tag di studio (pulsanti attiva/disattiva, salvati subito) e una nota libera. Nella lista Mani le mani annotate hanno un segno ✎ e c'è il filtro «Tag» (un tag preciso o «con un tag o una nota»).
   Replay grafico passo per passo (6.12) su un tavolo ovale con l'hero in basso. Si va avanti e indietro con ◀ ▶ o con le frecce della tastiera (Home/End per inizio e fine). «▶ Riproduci» fa avanzare da solo un passo alla volta: lenta 2 s, normale 1 s, veloce 0,5 s, con partenza lenta se il sistema chiede di ridurre il movimento. Si ferma all'ultimo passo, riparte dall'inizio se avviata alla fine, si avvia e ferma anche con la barra spaziatrice e si interrompe cambiando mano. Sotto, i giocatori con i risultati e il testo originale con le azioni evidenziate per strada, più il pulsante «Copia».
7. **Preflop** — le tabelle preflop a 100bb del modulo della sezione 13 (`PreflopView`), all'indirizzo `#/preflop`. Non dipendono dalle mani importate. Modalità, scenario e mano ispezionata stanno nell'URL (`#/preflop?modo=apertura&scenario=HJ&mano=55`, vedi 13.3).
8. **Teoria** — le voci di teoria del modulo della sezione 15 (`TheoryView`), all'indirizzo `#/teoria`; `#/teoria/<id>` apre la voce `<id>` e ci scorre sopra.
9. **Impostazioni** — nome dell'hero, tema, backup, import dei progressi di studio (15.4) ed eliminazione dei dati.

Accessibilità: tutti i controlli raggiungibili da tastiera, `aria-label` sugli elementi solo icona, contrasto sufficiente su entrambi i temi.

Acronimi (VPIP, PFR, 3-bet, steal, fold contro steal, C-bet, C-bet al turn, fold e raise contro c-bet, WTSD, W$SD, AF, bb, bb/100, all-in EV, posizioni, s/o) con tooltip esplicativo: si apre al passaggio del mouse e al focus da tastiera, si chiude con Esc ed è letto dai lettori di schermo. Le spiegazioni stanno in un unico glossario (`src/ui/glossary.ts`), coerente con le definizioni della sezione 6. Eccezione: le righe della tabella delle mani (Riepilogo e lista Mani) e del riquadro «Preflop contro il solver» non hanno tooltip, perché scorrendo veloce resterebbero aperti; la posizione lì è testo semplice.

## 9. Esportazione per Claude

Pulsante nel dettaglio sessione. Produce un testo da copiare, nel formato:

```
SESSIONE Botolphia VII — 2026-11-25 — 79 mani
Risultato hero: +218,0 bb (+€4,36), ricariche €0,97, stack finale €7,33
Hero: VPIP 34% · PFR 20% · 3-bet 19% (26 casi) · Steal 38% · Fold steal 66% · C-bet 64% · C-bet turn 50% · Fold c-bet 45% · Raise c-bet 9% · WTSD 27% · W$SD 57% · AF 1,9
Avversari principali: GiocatoreA 78 mani 33/26 [Regular con leak] · GiocatoreB 57 mani 39/23 [Fish] · …

MANI SELEZIONATE
<testo originale delle mani, separate da due righe vuote>
```

Le mani selezionate restano nel formato originale di PokerStars, così possono essere caricate anche su GTO Wizard.

**Altri gruppi di mani.** Lo stesso pulsante «Esporta per Claude» c'è anche:
- nel pannello della selezione del grafico (Riepilogo);
- nella lista Mani, per le mani filtrate;
- nella schermata Mano, per la singola mano.

Testo:
```
SELEZIONE DEL GRAFICO: MANI 115–190 — dal 24/11/2026 al 25/11/2026 — 76 mani
Risultato hero: −34,0 bb (−€0,68)
Hero: VPIP … · PFR … · …
Avversari principali: …

NOTE DI STUDIO
Mano #262817521703 (Botolphia VII, 25/11/2026 12:48): [Cooler] nota

MANI
<testo originale delle mani, separate da due righe vuote>
```
- Risultato, statistiche e avversari sono calcolati sulle mani del gruppo.
- Si esportano al massimo **50 mani**, nell'ordine del gruppo, con un avviso se sono di più.
- Le note di studio stanno in una sezione a parte, prima delle mani, così il loro testo resta nel formato originale. La sezione compare anche nell'export di sessione.

Anche l'operazione inversa: **importare le etichette e le note di Claude** incollando un JSON `{ "nome": { "label": "...", "note": "..." } }`, che va in `claudeLabel` / `claudeNote` senza toccare quelle dell'utente.

## 10. Dati iniziali

Etichette e note già assegnate nelle analisi delle prime sessioni (da importare come `claudeLabel` / `claudeNote`) e riepiloghi delle sessioni (campo `summary`). Contengono nomi e giudizi su altri giocatori, quindi **non stanno nel repository**: si tengono in un file JSON locale (`private/seed.json`, fuori da git) e si caricano da Impostazioni → «Dati iniziali».

```json
{
  "players": { "nome": { "label": "Fish", "note": "..." } },
  "sessionSummaries": { "Nome tavolo": "riepilogo" }
}
```

- Le etichette vanno in `claudeLabel` / `claudeNote`, senza toccare quelle dell'utente.
- Un riepilogo si applica alle sessioni di quel tavolo che non ne hanno già uno; i tavoli non ancora importati vengono segnalati.
- L'operazione è idempotente e si può ripetere dopo aver importato altre sessioni.
- I numeri di mano `#n` nei riepiloghi sono la posizione della mano nel file, a partire da 1.

## 11. Test e valori di riferimento

Fixture: i sei file di hand history in `fixtures/` (NL2 €0,01/€0,02) e il file `fixtures/reference.json` con il nome dell'hero e i valori attesi, compresi quelli che citano altri giocatori. Contengono nomi di altri giocatori: `fixtures/` resta **fuori da git** (il repository è pubblico) e il README spiega dove procurarle. Senza quei file i test di riferimento vengono saltati.

I valori qui sotto sono stati calcolati con l'algoritmo di questa specifica e verificati contro gli stack della mano successiva. **I test devono riprodurli esattamente.**

### Sessioni (hero)

| Tavolo | Data | Mani | Netto € | Ricariche € | Stack finale € | Netto bb |
|---|---|---|---|---|---|---|
| Alhajoth VI | 2026-11-24 | 40 | +0,23 | 0 | 2,23 | +11,5 |
| Telamon VII | 2026-11-24 | 24 | −1,01 | 0 | 0,99 | −50,5 |
| Thusnelda VII | 2026-11-24 | 158 | −3,82 | 2,00 | 0,18 | −191,0 |
| Venetia VII | 2026-11-24 | 64 | −2,00 | 0 | 0,00 | −100,0 |
| Galanthus VII | 2026-11-25 | 88 | −0,91 | 1,13 | 2,22 | −45,5 |
| Botolphia VII | 2026-11-25 | 79 | +4,36 | 0,97 | 7,33 | +218,0 |
| **Totale** | | **453** | **−3,15** | **4,10** | | **−157,5** |

Ultimo valore del grafico cumulato: −157,5 bb.

### Contatori dell'hero per sessione

| Tavolo | hands | vpip | pfr | limp | 3b | 3bOpp | f3b | f3bOpp | flops | wtsd | wsd | cbet | cbetOpp | aggr | calls |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Alhajoth VI | 40 | 12 | 8 | 0 | 0 | 15 | 0 | 0 | 10 | 0 | 0 | 3 | 4 | 7 | 5 |
| Telamon VII | 24 | 9 | 6 | 0 | 1 | 14 | 0 | 0 | 7 | 2 | 0 | 1 | 3 | 4 | 4 |
| Thusnelda VII | 158 | 49 | 37 | 0 | 5 | 55 | 4 | 4 | 39 | 10 | 5 | 7 | 16 | 26 | 11 |
| Venetia VII | 64 | 21 | 15 | 1 | 1 | 13 | 0 | 1 | 27 | 5 | 2 | 4 | 9 | 10 | 3 |
| Galanthus VII | 88 | 38 | 31 | 1 | 4 | 27 | 1 | 2 | 33 | 10 | 5 | 15 | 19 | 30 | 10 |
| Botolphia VII | 79 | 27 | 16 | 2 | 5 | 26 | 1 | 1 | 26 | 7 | 4 | 7 | 11 | 21 | 11 |
| **Totale** | 453 | 156 | 113 | 4 | 16 | 150 | 6 | 8 | 142 | 34 | 16 | 37 | 62 | 98 | 44 |

Statistiche risultanti: VPIP 34%, PFR 25%, 3-bet 11%, fold contro 3-bet 75% (8 casi), c-bet 60%, WTSD 24%, W$SD 47%, AF 2,2.

Affidabilità del bb/100 (6.17) su tutte le 453 mani: bb/100 −34,77, deviazione standard 111,38 bb/100, errore standard 52,33, intervallo al 95% da −137,34 a +67,80, probabilità di essere vincente 25,3%, mani per un intervallo di ±5 bb/100: 190.635.

Rake pagato dall'hero (6.18) su tutte le 453 mani: €1,45 = 72,5 bb (16,0 bb/100) in 55 piatti, su €7,62 di rake totale delle stesse mani; risultato senza rake −€1,70 = −85,0 bb (−18,8 bb/100). Su ogni mano delle fixture la somma delle quote è il rake.

Per tipo di avversario (6.19), con le sole etichette automatiche (nessun profilo): 135 mani giocate contro almeno un avversario VPIP. Per etichetta: Roccia 6 mani −160,5 bb, Fish 49 mani +131,5 bb, Balena 51 mani −109,0 bb, senza etichetta 73 mani +17,5 bb. Per fish al tavolo: nessuno 42 mani −132,0 bb, 1 → 130 mani +190,0 bb, 2 → 195 mani −98,5 bb, 3 o più 86 mani −117,0 bb.

C-bet per tipo di piatto (6.20) dell'hero, nell'ordine flops, cbet, cbetOpp, cbetTurn, cbetTurnOpp, foldCbet, foldCbetOpp, raiseCbet:

| Piatto | Al flop | Contatori |
|---|---|---|
| Un rilancio | in posizione | 48, 17, 30, 4, 6, 1, 2, 0 |
| Un rilancio | fuori posizione | 55, 14, 23, 4, 9, 11, 14, 0 |
| 3-bet | in posizione | 5, 3, 3, 0, 0, 0, 1, 0 |
| 3-bet | fuori posizione | 7, 3, 6, 0, 0, 1, 1, 0 |
| 4-bet o più | in posizione | 0, 0, 0, 0, 0, 0, 0, 0 |
| 4-bet o più | fuori posizione | 1, 0, 0, 0, 0, 0, 0, 0 |

Altri 26 flop sono in piatti limpati. Le somme danno i contatori c-bet della tabella dell'hero. Segnale: nei piatti con un rilancio la c-bet fuori posizione (14/23, 61%) non è più bassa di quella in posizione (17/30, 57%).

### Contatori di alcuni avversari (tutte le sessioni)

Per cinque avversari, `fixtures/reference.json` contiene `hands`, `vpip`, `pfr`, `limp`, `threeBet`, `threeBetOpp`, `flops`, `wtsd`, `wsd`, `aggr`, `calls` e i tavoli in cui sono comparsi. I nomi non si riportano qui.

### Altri test obbligatori

- Per **ogni** mano delle fixture: `Σ net = −rake`.
- Per ogni sessione: `heroEnd − heroStart − rebuys = Σ net`.
- Import doppio dello stesso file: nessuna mano o sessione duplicata.
- Mano con side pot (Botolphia VII, mano #77, hand ID 262817521703): l'hero vince €5,58 in due righe `collected`; il suo `net` è +€2,75.
- Giocatore seduto fuori (stessa mano): non compare tra i giocatori della mano.
- Nome con caratteri speciali (`/`, in Galanthus VII) letto correttamente.
- Mano in heads-up e a 3 giocatori: posizioni assegnate secondo 6.4.

## 12. Roadmap

1. **M1 — Parser e statistiche.** `splitHands`, `parseHand`, `net`, sessioni, ricariche, contatori. Tutti i test della sezione 11 verdi. Nessuna interfaccia.
2. **M2 — Persistenza e import.** Dexie, import da file con deduplicazione, report dell'import, backup ed eliminazione dati.
3. **M3 — Riepilogo e sessioni.** Grafico, statistiche dell'hero, elenco e dettaglio sessioni, mani più grandi.
4. **M4 — Avversari.** Elenco, dettaglio, etichette e note, etichetta automatica, import delle etichette di Claude, dati iniziali della sezione 10.
5. **M5 — Esportazione per Claude** e visualizzazione della singola mano.
6. **Fatto dopo M5:** statistiche per posizione (6.7), risultati per mano iniziale (6.8), linee showdown (6.9), filtri per periodo e stake (6.10), serate multi-tavolo (6.3).
7. **Dopo:** tavoli Zoom.
8. **M7 — Modulo teoria** (sezione 15): porting delle voci e dello stato di studio, import dei progressi dall'app di studio, test della sezione 15.6 verdi.

Ogni milestone si chiude con: test verdi, build senza errori di TypeScript, prova manuale con le fixture.

## 13. Modulo preflop (porting dall'app di studio)

Il modulo preflop arriva dall'app di studio `poker_cash_coach.jsx`, da copiare in `reference/poker_cash_coach.jsx` (solo come riferimento: non va importato nel build). Lì è un unico file React con stile Tailwind; nella webapp va diviso in moduli e lo stile convertito in **CSS Modules** (Tailwind non è installato e non va aggiunto).

### 13.1 Struttura

```
src/preflop/
├─ data.ts               ← tabelle, frequenze miste, fonti, etichette degli scenari
├─ charts.ts             ← funzioni pure: insiemi, griglie, percentuali, etichette delle celle
├─ PreflopView.tsx       ← componente
├─ PreflopView.module.css
└─ preflop.test.ts
```

### 13.2 Cosa portare dall'app di studio

- **Dati** (`data.ts`), da copiare senza modificare i valori: `CASH_DEEP`, `CASH_DEEP_MIX`, `CASH_DEEP_SOURCE`, `CASH_BB_VS_LIMP`, `CASH_FACING`, `CASH_FACING_MIX`, `CASH_FACING_SOURCE`, `CASH_REACT3`, `CASH_REACT3_MIX`, `CASH_REACT3_SOURCE`, `CASH_REACT4`, `CASH_SQUEEZE`, e le etichette `REACT3_BASE`, `REACT3_LABEL`, `REACT4_LABEL`, `SQUEEZE_LABEL`, `FACING_OPENERS`, `MODES`, `MODE_NOTE`.
- **Logica** (`charts.ts`): `RANKS`, `handAt`, `ALL_HANDS`, `combosOf`, `toSet`, `pctOfSet`, `fmtPct`, `SETS`, `freqOf`, `mixPct`, `openFreqOf`, `limpPctFor`, `openPctFor`, `chartFor`, `scenarioKeys`, `scenarioLabel`, `catOfHand`, `catLabel`, `cellBackground`, `CAT_COLOR`.
- **Interfaccia** (`PreflopView.tsx`): il componente `PreflopView`. Le classi Tailwind vanno tradotte in regole CSS equivalenti; colori e caratteri come in sezione 8. Icone da `lucide-react`, se servono.

Tipi minimi da definire in `data.ts`:

```ts
type Hand = string;                                   // "AKs", "QJo", "77"
type Range = string;                                  // mani separate da spazi
type Mix = number | { r: number; l: number };         // % di rilancio, oppure rilancio e seconda azione (limp o call)
type MixTable = Record<string, Record<Hand, Mix>>;    // per scenario
```

Le funzioni di `charts.ts` devono essere pure (nessun accesso a React o al DOM), così il tracker le usa per confrontare le decisioni preflop dell'hero con le tabelle («deviazioni dal solver», 6.15).

### 13.3 Comportamento da conservare

- Cinque modalità: apertura, contro un rilancio, reazione a una 3-bet, reazione a una 4-bet, squeeze.
- Griglia 13×13; ogni cella mostra la categoria, e per le mani miste un riempimento proporzionale (rosso per rilancio/3-bet/4-bet, verde per limp/call/check, scuro per fold) con `aria-label` del tipo «55: rilancia 48%» o «A2s: 3-bet 49% · call 51%».
- Ispezione della mano: toccando una cella si vede l'azione della mano in tutti gli scenari della modalità.
- Nota della fonte sotto ogni tabella da solver e percentuali pesate per le mani miste.
- Lo scenario «BB (difesa)» generico è stato rimosso e non va reintrodotto.
- Stato nell'URL (`src/preflop/url.ts`): `modo` (id della modalità), `scenario` (chiave di `scenarioKeys`), `mano` (una delle 169). Valori sconosciuti diventano quelli predefiniti (apertura del BTN, nessuna mano); lo stato predefinito ha l'indirizzo senza query. `PreflopView` riceve lo stato come proprietà e segnala ogni scelta; senza proprietà lo tiene al suo interno.

### 13.4 Valori di riferimento per i test

Percentuali pesate (combinazioni × frequenza / 1326), arrotondate a un decimale:

| Spot | Valore atteso |
|---|---|
| Apertura UTG | 17,5% |
| Apertura HJ | 21,7% |
| Apertura CO | 27,8% |
| Apertura BTN | 40,5% |
| Apertura SB | 35,3% rilancio, 12,8% limp |
| BB contro limp del SB | 42,5% rilancio |
| SB contro la 3-bet del BB | 26% 4-bet, 9% call (quote del range di rilancio del SB, pesate per la frequenza di apertura) |

Difese contro un rilancio (3-bet %, call %):

| Spot | 3-bet | Call | Spot | 3-bet | Call |
|---|---|---|---|---|---|
| HJ contro UTG | 7,4 | 1,3 | SB contro UTG | 6,6 | 2,9 |
| CO contro UTG | 7,5 | 1,9 | SB contro HJ | 7,9 | 3,2 |
| CO contro HJ | 8,4 | 1,9 | SB contro CO | 10,3 | 2,3 |
| BTN contro UTG | 7,5 | 3,3 | SB contro BTN | 13,9 | 2,2 |
| BTN contro HJ | 8,8 | 3,4 | BB contro UTG | 5,1 | 17,6 |
| BTN contro CO | 11,3 | 2,7 | BB contro HJ | 7,0 | 19,2 |
| BB contro SB | 17,5 | 25,5 | BB contro CO | 8,9 | 22,6 |
| | | | BB contro BTN | 13,0 | 26,5 |

Celle campione (etichetta attesa):

- Apertura HJ: `55` → «rilancia 48%»; `K4s` → «rilancia»; `98s` → «fold».
- Apertura UTG: `77` → «rilancia 76%»; `22` → «fold».
- Apertura SB: `T5s` → «limp»; `A8s` → «rilancia 50% · limp 50%»; `Q8o` → «limp 54%»; `94s` → «fold».
- BB contro limp del SB: `A6s` → «rilancia 46% · check 54%»; `72o` → «check».
- HJ contro UTG: `AQs` → «3-bet 61% · call 39%»; `ATs` → «3-bet 48% · call 33%»; `QJs` → «fold».
- BB contro SB: `A2s` → «3-bet 49% · call 51%»; `J4s` → «3-bet 66% · call 7%».
- SB contro la 3-bet del BB: `TT` → «4-bet»; `KQs` → «call»; `99` → «4-bet 49% · call 51%».

In più, per ogni tabella con frequenze miste: per ogni mano `r + l ≤ 100`.

## 14. Convenzioni

- TypeScript `strict`; nessun `any` nel parser e nelle statistiche.
- Funzioni del parser e delle statistiche **pure** (nessun accesso al database o al DOM), così sono testabili da sole.
- Commit piccoli, un argomento per commit, messaggio in italiano all'imperativo («Aggiungi calcolo delle ricariche»).
- Ogni bug trovato su una mano reale diventa una fixture minima con un test.
- Nessuna dipendenza che faccia richieste di rete a runtime.

## 15. Modulo teoria (porting dall'app di studio)

Il modulo teoria arriva da `reference/poker_cash_coach.jsx`, come il preflop. Contiene 61 voci di teoria scritte in italiano, collegate agli argomenti della mappa di studio del corso. Come per il preflop: stile in **CSS Modules**, niente Tailwind.

### 15.1 Struttura

```
src/theory/
├─ data.ts              ← THEORY (voci) e MAP (macroaree, moduli, argomenti)
├─ links.ts             ← funzioni pure: collegamenti voce ↔ argomenti, stato complessivo, ricerca
├─ statLinks.ts         ← collegamenti dal tracker alle voci (15.7)
├─ TheoryView.tsx
├─ TheoryView.module.css
└─ theory.test.ts
```

### 15.2 Dati da portare (senza modificare i testi)

- `THEORY`: array di voci `{ id, title, modulo, body: string[], esempio?: string }`.
- `MAP`: array di macroaree `{ id, title, color, modules: [{ id, title, topics: [{ id, label, entries?: string[] }] }] }`. `entries` contiene gli `id` delle voci collegate all'argomento.
- `STATUS_ORDER = ["todo", "studying", "clear"]`, `STATUS_LABEL = { todo: "Da fare", studying: "In studio", clear: "Chiaro" }`.

```ts
type Status = "todo" | "studying" | "clear";
interface TheoryEntry { id: string; title: string; modulo: string; body: string[]; esempio?: string }
interface Topic { id: string; label: string; entries?: string[] }
interface Module { id: string; title: string; topics: Topic[] }
interface Area { id: string; title: string; color: string; modules: Module[] }
```

I testi usano la tipografia italiana: virgolette «», apostrofo ’ nei testi mostrati, decimali con la virgola. Non vanno «normalizzati».

### 15.3 Logica (`links.ts`, funzioni pure)

- `entryInfo(map)`: per ogni voce, la macroarea e l'elenco degli argomenti che la citano. Una voce può essere collegata a più argomenti (`p-bb-pol` è citata da 4 argomenti) e un argomento può avere più voci (`r3-oop` ne ha 2).
- `overallStatus(entryId, status)`: `"clear"` se tutti gli argomenti collegati sono chiari; `"studying"` se almeno uno non è «da fare»; altrimenti `"todo"`. Un argomento senza stato salvato vale `"todo"`.
- `setEntryStatus(entryId, value)`: «Segna come» imposta lo stesso stato su **tutti** gli argomenti collegati alla voce.
- `matches(entry, query)`: ricerca senza distinzione di maiuscole su titolo, paragrafi ed esempio.
- `comingSoon(map)`: macroaree con argomenti senza voci collegate. Oggi è vuoto: la sezione «In preparazione» deve comparire solo se non è vuota.

### 15.4 Persistenza

Nuova tabella Dexie `study`, chiave `topicId`, valori `{ status: Status, note?: string }`. Va inclusa nel backup JSON (sezione 7).

Importazione dei progressi dall'app di studio: un file JSON `{ status: { [topicId]: Status }, notes: { [topicId]: string } }`, lo stesso formato che l'app di studio salva oggi. L'import unisce: per ogni argomento vince il valore importato.

### 15.5 Interfaccia

- **Ricerca** in alto: «Cerca un concetto (per esempio MDF, squeeze, blocker)…». Con una ricerca attiva, le voci trovate si aprono tutte.
- **Voci raggruppate per macroarea**, nell'ordine di `MAP`. Ogni gruppo ha un titolo sottolineato con il colore della macroarea: m1 `#3E6353`, m2 `#C9A24B`, m3 `#7B6BB5`, m4 `#B5534F`.
- **Ogni voce è una scheda «carta»:** sfondo `#F1E8D6`, testo `#241F16`. Intestazione con il modulo (maiuscoletto, mono, colore `#8A8375`), il titolo (Fraunces) e un pallino di stato: vuoto per «da fare», `#C9A24B` per «in studio», `#6FA386` per «chiaro». Toccando l'intestazione si apre e si chiude.
- **Voce aperta:** paragrafi con interlinea 1,65; se c'è un esempio, riquadro con sfondo `#E4D9C0` ed etichetta «Esempio ·» in `#8C3A3A`; in fondo i tre pulsanti «Segna come»: Da fare, In studio, Chiaro. Non si elencano gli argomenti collegati: quasi sempre coincidono con la voce stessa.
- **Ancore:** ogni scheda ha `id="entry-<id>"`. Il percorso `#teoria/<id>`, o l'equivalente nel router, apre la voce e ci scorre sopra. Serve per collegare le voci da altre parti della webapp, per esempio dal tracker.
- **Accessibilità:** pulsanti con `aria-expanded`, ricerca con `aria-label`.

La mappa di studio (vista per macroaree con lo stato di ogni argomento e le note) **non** fa parte di questo porting. Se servirà, sarà una tappa separata; i dati (`MAP` e tabella `study`) sono già pronti.

### 15.6 Valori di riferimento per i test

- 61 voci, `id` unici; 4 macroaree; 63 argomenti con `id` unici.
- Argomenti per macroarea: m1 13, m2 19, m3 12, m4 19. Tutti collegati ad almeno una voce.
- Voci per modulo: Fondamenti 13; Preflop · Unopened 3; Preflop · 3-bet 2; Preflop · Reazioni alle 3-bet 6; Preflop · Reazioni alle 4-bet 2; Preflop · Difesa del BB 4; Postflop · Accenni 7; Postflop · Albero di size 5; Analisi del tavolo · HUD 12; Analisi del tavolo · Table Score 7.
- Ogni voce è citata da almeno un argomento, e ogni `entries` punta a una voce esistente.
- 21 voci hanno un esempio.
- Ogni paragrafo ha più di 40 caratteri e nessun testo contiene virgolette doppie dritte (`"`).
- Ricerca: `donk` trova «Donk bet del BB» e «Donk bet e limp»; `geometrica` trova «Sizing postflop: piccolo, grande, overbet»; `commissione` trova «Rake».
- `setEntryStatus("p-bb-pol", "clear")` imposta «clear» su 4 argomenti; dopo, `overallStatus("p-bb-pol")` vale «clear».
- Con un solo argomento su due in «studying», lo stato complessivo è «studying».
- `comingSoon(MAP)` è vuoto, quindi la sezione «In preparazione» non viene mostrata.

### 15.7 Collegamenti dal tracker

`src/theory/statLinks.ts` collega le parti del tracker alle voci, aperte con `#/teoria/<id>`:

| Da | Voci |
|---|---|
| VPIP, PFR | `p-open`, `hud-gen` |
| 3-bet | `p-3bet-ip`, `p-bb-pol` |
| Fold contro 3-bet | `p-react-3bet` |
| Steal | `hud-popup-rfi`, `p-open`, `p-sbopen` |
| Fold contro steal | `p-bb-rfi`, `hud-popup-rfi` |
| C-bet al flop | `post-cb-ip`, `hud-cbet` |
| C-bet al turn | `hud-cbet` |
| Fold contro c-bet | `hud-foldcb` |
| Raise contro c-bet | `hud-raisecb` |
| WTSD, W$SD | `hud-wtsd` |
| AF | `post-sizing` |
| Spot: apertura (6.15) | `p-open`; dal SB anche `p-sbopen` |
| Spot: contro un rilancio | dal BB `p-bb-rfi`, `p-bb-pol`; dal SB `p-3bet-sb`; dalle altre posizioni `p-3bet-ip` |
| Spot: SB contro la 3-bet del BB | `p-sb-3bet` |
| Spot: BB contro il limp del SB | nessuna voce dedicata |
| Etichette degli avversari | voce Table Score: Regular forte `ts-regforte`, Regular medio `ts-regmedio`, Regular con leak `ts-regleak`, Roccia `ts-roccia`, Ibrido / bot `ts-bot`, Fish `ts-fish`, Balena `ts-balena` |

Dove compaiono:
- in «Le tue statistiche» (Riepilogo e dettaglio sessione), sotto un valore fuori riferimento: «Approfondisci: <titolo> · <titolo>»;
- nel riquadro «Preflop contro il solver», colonna «Teoria», e nella riga della schermata Mano, dopo «Vedi la griglia»;
- nel dettaglio avversario, sotto il nome: «Table Score: <titolo>» per l'etichetta mostrata e, se l'automatica è diversa (6.6), «auto: <etichetta>» con il link alla sua voce.

Un test verifica che ogni id usato esista in `THEORY` e che ogni statistica abbia almeno una voce.
