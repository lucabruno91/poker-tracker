/**
 * Dati del modulo teoria (SPEC §15), copiati dall'app di studio
 * `poker_cash_coach.jsx` senza modificare i testi: voci di teoria (THEORY) e
 * mappa del corso (MAP: macroaree, moduli, argomenti con le voci collegate).
 * Le funzioni che li usano sono in links.ts.
 */

/** Stato di studio di un argomento. */
export type Status = "todo" | "studying" | "clear";

export interface TheoryEntry {
  id: string;
  title: string;
  modulo: string;
  body: string[];
  /** Nei dati dell'app di studio le voci senza esempio hanno `null`. */
  esempio?: string | null;
}

export interface Topic {
  id: string;
  label: string;
  /** id delle voci di teoria collegate all'argomento. */
  entries?: string[];
}

export interface Module {
  id: string;
  title: string;
  topics: Topic[];
}

export interface Area {
  id: string;
  title: string;
  color: string;
  modules: Module[];
}

export const STATUS_ORDER: Status[] = ["todo", "studying", "clear"];
export const STATUS_LABEL: Record<Status, string> = { todo: "Da fare", studying: "In studio", clear: "Chiaro" };

export const THEORY: TheoryEntry[] = [
 {
  "id": "f-comb",
  "title": "Numero di combinazioni (coppie, suited, offsuit)",
  "modulo": "Fondamenti",
  "body": [
   "Ogni mano di partenza può formarsi in più modi, che si chiamano combinazioni o «combo». Una coppia (per esempio KK) si forma in 6 modi, una mano suited (AKs) in 4, una offsuit (AKo) in 12. In tutto ci sono 1326 combinazioni di due carte.",
   "Per trasformare le combo in percentuale basta dividere per 1326: AA (6 combo) è lo 0,45% di tutte le mani, AKs (4) lo 0,30%, AKo (12) lo 0,90%. Le mani offsuit pesano molto di più delle suited perché i semi diversi si combinano in più modi.",
   "Il conteggio serve a tre cose: costruire e confrontare range («questo range è il 12% del mazzo»), capire quanti valori e quanti bluff contiene e calcolare l'effetto delle carte che hai in mano (vedi Blocker)."
  ],
  "esempio": "Un range «QQ+ e AK» vale 6+6+6 (QQ, KK, AA) + 4 (AKs) + 12 (AKo) = 34 combinazioni, circa il 2,6% delle mani."
 },
 {
  "id": "f-equity",
  "title": "Equity e fold equity",
  "modulo": "Fondamenti",
  "body": [
   "L'equity è la tua quota di piatto in percentuale: la probabilità di vincere la mano (più metà delle volte che pareggi) contro il range dell'avversario, se le carte comuni uscissero fino in fondo. Non dipende dalla puntata: è una proprietà delle carte.",
   "La fold equity è la probabilità che l'avversario foldi quando punti o rilanci. Quando punti vinci in due modi: perché l'avversario folda (fold equity) o perché porti la mano allo showdown e vinci (equity). Per questo un bluff senza equity può essere in profitto, e una mano con poca equity ma con buoni blocker diventa un buon bluff.",
   "Un bluff puro (senza equity) va in pari se l'avversario folda almeno una frazione pari a puntata ÷ (piatto + puntata)."
  ],
  "esempio": "Punti 50 in un piatto da 100 con una mano senza equity. Se folda vinci 100, se chiama perdi 50: vai in pari se folda almeno il 33% delle volte (50 ÷ 150)."
 },
 {
  "id": "f-ev",
  "title": "Expected Value (EV)",
  "modulo": "Fondamenti",
  "body": [
   "L'EV, o valore atteso, è il risultato medio di una decisione se la ripetessi infinite volte. Si calcola moltiplicando ogni esito per la sua probabilità e sommando: EV = (probabilità di vincere × quanto vinci) − (probabilità di perdere × quanto perdi).",
   "Una decisione si giudica dall'EV, non dal risultato di quella mano: chiamare con il 30% di equity quando serve il 25% è +EV anche se perdi questa volta, e una giocata −EV resta sbagliata anche se ti va bene. Si vince accumulando decisioni +EV su un campione grande.",
   "L'EV serve a confrontare le alternative (chiamare, foldare, rilanciare): si sceglie quella con l'EV più alto. Il fold vale zero rispetto a quello che hai ancora da investire."
  ],
  "esempio": "Chiami 20 in un piatto da 60 con il 30% di equity. Se vinci (30%) guadagni i 60 già nel piatto, se perdi (70%) perdi i 20 della chiamata: EV = 0,30 × 60 − 0,70 × 20 = 18 − 14 = +4. Con il 20% di equity: 0,20 × 60 − 0,80 × 20 = 12 − 16 = −4, da foldare. Scorciatoia per il tavolo: equity × piatto finale − chiamata, cioè 0,30 × 80 − 20 = +4. Dà lo stesso risultato perché la chiamata la paghi sempre, e quando vinci ti torna dentro il piatto finale."
 },
 {
  "id": "f-blockers",
  "title": "Blocker (carte bloccanti)",
  "modulo": "Fondamenti",
  "body": [
   "Un blocker è una carta che hai in mano e che quindi l'avversario non può avere. Nel mazzo ci sono 4 carte per ogni valore: se tieni un Asso, all'avversario ne restano 3, quindi AA passa da 6 a 3 combinazioni e AK da 16 a 12.",
   "I blocker servono in due modi. Nei bluff: scegli mani che bloccano le combinazioni forti con cui l'avversario chiamerebbe o rilancerebbe (per esempio A5s contro un range che contiene AA e AK), così folda più spesso. Nei call: se blocchi le mani di valore dell'avversario, è più probabile che stia bluffando.",
   "Un blocker non cambia la forza della tua mano: sposta le probabilità sul range dell'avversario. È un piccolo vantaggio da usare quando sei indeciso tra due scelte."
  ],
  "esempio": "Con A♠5♠ contro un'apertura da UTG l'avversario ha AA in 3 modi invece di 6 e AK in 12 invece di 16: la tua 3-bet bluff incontra meno mani che 4-bettano."
 },
 {
  "id": "f-potodds",
  "title": "Pot odds",
  "modulo": "Fondamenti",
  "body": [
   "Le pot odds sono il prezzo che ti offre il piatto: quanto devi pagare per chiamare rispetto a quanto puoi vincere. L'equity minima che ti serve è: chiamata ÷ (piatto + puntata dell'avversario + tua chiamata).",
   "Se l'avversario punta 50 in un piatto da 100, devi pagare 50 per vincere 150: ti serve il 25% di equity (50 ÷ 200). Se la tua equity contro il suo range è maggiore, chiamare è +EV.",
   "Con un progetto contano anche gli incassi nelle street successive (implied odds), ma l'equity di base resta il punto di partenza."
  ],
  "esempio": "Chiamare 25 in un piatto da 100 (puntata di un quarto) richiede il 17% (25 ÷ 150); chiamare un all-in pari al piatto richiede il 33% (100 ÷ 300)."
 },
 {
  "id": "f-oddsnot",
  "title": "Notazione delle odds",
  "modulo": "Fondamenti",
  "body": [
   "Le odds si scrivono in due modi: come rapporto («3 a 1») o come percentuale di equity necessaria («25%»). La conversione è semplice: con odds «x a 1», l'equity che ti serve è 1 ÷ (x + 1). Quindi 2:1 = 33%, 3:1 = 25%, 4:1 = 20%.",
   "Dalla puntata dell'avversario ricavi subito le odds che ti offre: mezzo piatto → 3:1 (25%), due terzi → 2,5:1 (29%), piatto pieno → 2:1 (33%), doppio piatto → 1,5:1 (40%). Impararle a memoria è utile al tavolo: non devi calcolare, confronti l'equity con la soglia.",
   "Le stesse odds valgono per chi punta: con mezzo piatto serve il 25% di bluff nel range perché chiamare a 3:1 sia indifferente."
  ],
  "esempio": null
 },
 {
  "id": "f-mdf",
  "title": "Minimum Defense Frequency (MDF)",
  "modulo": "Fondamenti",
  "body": [
   "La MDF è la frazione minima del tuo range con cui devi continuare (chiamare o rilanciare) contro una puntata per non lasciare che l'avversario guadagni con qualsiasi bluff. Si calcola: MDF = piatto ÷ (piatto + puntata).",
   "Contro mezzo piatto devi difendere circa il 67% del range, contro il piatto pieno il 50%, contro una puntata doppia del piatto il 33%. Non significa chiamare con tutto: significa continuare con le mani migliori, con i progetti e con i bluff catcher, e foldare solo il fondo del range.",
   "In pratica ai limiti bassi gli avversari bluffano meno di quanto la teoria permetta: contro puntate grandi puoi difendere meno della MDF, contro puntate piccole conviene difendere di più."
  ],
  "esempio": "Contro una puntata di 50 in un piatto da 100 la MDF è 100 ÷ 150 = 67%: su 100 mani del tuo range devi continuare con 67."
 },
 {
  "id": "f-rule24",
  "title": "Regola del 2 e del 4",
  "modulo": "Fondamenti",
  "body": [
   "Per stimare l'equity di un progetto senza calcoli: conta gli out (le carte che ti fanno vincere) e moltiplicali per 2 se manca una sola carta (dal turn al river) o per 4 se ne mancano due (dal flop al river). Con più di 9-10 out la stima va ridotta di qualche punto.",
   "Valori da ricordare: colore 9 out (circa 35% dal flop), scala aperta 8 out (circa 32%), gutshot 4 out (circa 16%), due overcard 6 out (circa 24%). Conta solo gli out «puliti», quelli che ti danno la mano migliore e non ti mettono contro un progetto più forte.",
   "Confronta il risultato con le pot odds: se l'equity stimata supera la soglia, il call è +EV."
  ],
  "esempio": "Con un colore da completare al flop hai 9 out: 9 × 4 = 36% di arrivarci entro il river, 9 × 2 = 18% con una sola carta."
 },
 {
  "id": "f-depol",
  "title": "Range depolarizzato (o lineare)",
  "modulo": "Fondamenti",
  "body": [
   "Un range depolarizzato, detto anche lineare o «merged», è formato dalle mani migliori in ordine di forza, senza buchi né bluff estremi: per esempio tutte le mani dal top fino a una certa soglia (QQ+, AK, AQ, JJ, TT...). Contiene molte mani medio-forti che giocano bene anche se vengono chiamate.",
   "Si usa quando l'avversario chiama troppo e folda poco: i bluff puri perderebbero valore perché nessuno folda, mentre le mani forti e quelle di forza media guadagnano. Il suo opposto è il range polarizzato.",
   "La scelta tra le due strutture dipende dall'avversario: contro uno che folda molto conviene polarizzare (più bluff), contro uno che chiama molto conviene depolarizzare (più valore)."
  ],
  "esempio": null
 },
 {
  "id": "f-pol",
  "title": "Range polarizzato",
  "modulo": "Fondamenti",
  "body": [
   "Un range polarizzato è composto quasi solo da due estremi: mani fortissime (valore) e mani debolissime (bluff), con pochissime mani intermedie. È tipico delle puntate molto grandi (overbet, all-in) e delle 3-bet fatte con valore e bluff.",
   "Le mani medie conviene chiamarle o giocarle in modo più piccolo, perché non guadagnano abbastanza contro le mani migliori e non fanno foldare quelle peggiori. Quando qualcuno spara una size enorme, sta rappresentando il nut o un bluff puro.",
   "Il suo opposto è un range lineare o depolarizzato, dove la forza è continua da buona a fortissima."
  ],
  "esempio": "Una 3-bet polarizzata dal grande buio è fatta di AA-QQ e AK come valore più A5s-A2s come bluff, mentre le mani medie (TT, AJs, KQs) si chiamano."
 },
 {
  "id": "f-capped",
  "title": "Range cappato",
  "modulo": "Fondamenti",
  "body": [
   "Un range cappato è un range che non contiene le mani più forti, perché sono già state giocate in altro modo. Esempio: chi chiama (flat) un'apertura di solito fa 3-bet con AA, KK e AK, quindi il suo range di call non ha i set e i nut più alti: è «cappato».",
   "Contro un range cappato le tue puntate grandi hanno più fold equity e puoi rappresentare il nut, perché l'avversario non può avere le mani migliori. Al contrario, chi ha il range non cappato (chi ha rilanciato o 3-bettato) può puntare grande con più credibilità.",
   "Il concetto è la base del vantaggio di nut e spiega perché chi aveva iniziativa preflop punta più spesso e con size più grandi su certi board."
  ],
  "esempio": null
 },
 {
  "id": "f-condensed",
  "title": "Range condensato",
  "modulo": "Fondamenti",
  "body": [
   "Un range condensato è concentrato nel mezzo: contiene tante mani di forza media (coppie medio-piccole, Assi con kicker medio, suited connector) e poche mani molto forti o molto deboli. È tipico di chi chiama preflop: le mani migliori le 3-betta e le peggiori le folda. Un range condensato è anche cappato.",
   "Contro un range condensato conviene puntare per valore sottile con le mani medio-forti (le coppie peggiori della tua pagano) e bluffare con mani che bloccano le sue coppie: ha poche mani forti per fare check-raise.",
   "Se l'avversario mostra forza (un check-raise o un rilancio), il suo range cambia e diventa polarizzato verso il valore: riconoscere il momento è la parte più importante."
  ],
  "esempio": null
 },
 {
  "id": "p-open",
  "title": "Aprire per primo (unopened): range e dimensione",
  "modulo": "Preflop · Unopened",
  "body": [
   "Quando nessuno ha ancora rilanciato apri con un raise e mai con un limp; l'unica eccezione è il piccolo buio (vedi la voce dedicata). Il raise ti dà l'iniziativa e la possibilità di vincere il piatto subito. A 100bb la dimensione standard è 2,5 big blind da tutte le posizioni tranne il piccolo buio, che rilancia a 3,5 big blind.",
   "I range si allargano verso il bottone perché restano meno giocatori dietro e hai la posizione: secondo il solver, UTG circa il 17-18% delle mani, HJ circa il 22%, CO circa il 28% e BTN circa il 40%; il SB rilancia circa il 35% e fa limp con circa il 13% (vedi la voce dedicata). Un range di apertura è «nidificato»: ogni mano che apri da UTG la apri anche dalle posizioni successive, almeno con la stessa frequenza.",
   "Nell'area Preflop le tabelle di apertura vengono da un solver (6-max NL25, 100bb): le mani «miste» mostrano con quale frequenza si rilanciano e, dal piccolo buio, con quale frequenza si fa limp. Vengono da un solver anche: tutte le difese contro un rilancio, la risposta del BB al limp del SB e la reazione del SB alla 3-bet del BB. Ogni tabella da solver lo indica nella sua nota; le altre (le altre reazioni a 3-bet, le reazioni a 4-bet e lo squeeze) sono di riferimento."
  ],
  "esempio": null
 },
 {
  "id": "p-exploit",
  "title": "Aprire contro tavoli reali: gli exploit ai limiti bassi",
  "modulo": "Preflop · Unopened",
  "body": [
   "Le tabelle di partenza assumono avversari equilibrati. Ai limiti bassi (NL50 e simili) gli avversari sbagliano in modo prevedibile e si sfrutta cambiando range e dimensione.",
   "Se i blind foldano troppo ai furti, allarga le aperture da CO, bottone e piccolo buio. Se i blind difendono troppo (chiamano molto), stringi i bluff, apri con mani che giocano bene postflop e punta più grande con le mani di valore: il rilancio più grande guadagna di più perché pagano comunque.",
   "Se dietro ci sono giocatori che 3-bettano molto, riduci le aperture marginali e usa più 4-bet. Per saperlo servono le statistiche di ogni avversario: vedi la macroarea Analisi del tavolo."
  ],
  "esempio": null
 },
 {
  "id": "p-sbopen",
  "title": "Apertura dal piccolo buio: rilancio e limp",
  "modulo": "Preflop · Unopened",
  "body": [
   "Dal piccolo buio parli per ultimo preflop ma sei fuori posizione per tutta la mano contro il grande buio, e hai già mezzo big blind nel piatto. Per questo il solver non gioca solo raise or fold: rilancia circa il 35% delle mani e completa il big blind (limp) con circa il 13%. Il rilancio è più grande che dalle altre posizioni (3,5 big blind), per togliere al BB il prezzo vantaggioso che avrebbe contro un 2,5x.",
   "La strategia è molto mista: quasi ogni mano giocabile alterna rilancio e limp, così entrambi i range contengono mani forti e il BB non può attaccare i limp liberamente. Si rilanciano sempre le mani premium e molte mani che preferiscono vincere subito il piatto (Q7s-Q3s, K4s-K2s, A9o-A7o, A5o). Il limp prevale con gli A-x suited bassi (A7s, A4s, A3s) e con le suited alte non connesse come K9s, Q9s, J9s e QTs; le coppie medie si dividono circa a metà. Un'alternativa più semplice, usata da molti regular, è il raise or fold con circa il 40-45% delle mani: rende un po' meno del solver ma è molto più facile da eseguire.",
   "Dall'altra parte, contro il limp del SB il BB non folda mai, perché il check è gratis: secondo il solver rilancia a 3,5 bb circa il 42% delle mani e fa check con il resto. Rilancia sempre le mani forti e molte mani medie che vogliono il piatto subito, e fa check con un gruppo di mani medie che giocano bene a buon prezzo, come A8s, K9s, Q9s e J9s, così anche il range di check resta forte (tabella «BB contro limp del SB» nell'area Preflop)."
  ],
  "esempio": null
 },
 {
  "id": "p-3bet-ip",
  "title": "3-bet in posizione",
  "modulo": "Preflop · 3-bet",
  "body": [
   "Fare 3-bet in posizione significa rilanciare un'apertura avendo la posizione dopo il flop (di solito dal bottone o dal CO contro un'apertura delle posizioni precedenti). Ha tre scopi: valore (mani forti che vogliono più soldi nel piatto), fold equity (far foldare mani che chiamerebbero) e isolamento (giocare contro un solo avversario).",
   "Il range contiene mani di valore (QQ+, AK, a volte JJ, TT, AQ) e bluff con buon potenziale e blocker (A5s-A2s, a volte suited connector e K-x suited), in proporzione di circa 2 mani di valore per 1 bluff. La dimensione in posizione è circa 3 volte il rilancio (7,5-8 bb contro un'apertura da 2,5 bb).",
   "Quanti bluff aggiungere dipende da quanto l'avversario folda ai 3-bet: se folda poco, riduci i bluff e aumenta il valore.",
  "Contro le prime posizioni il solver gioca quasi solo 3-bet o fold (3-bet a 8 bb). L'HJ contro UTG 3-betta circa il 7,4% delle mani e chiama appena l'1,3%. Anche le mani forti alternano 3-bet e call (AQs, AJs, JJ), i bluff sono soprattutto A-x suited (sempre A4s, spesso A5s e A3s) e alcune K-x suited, mentre coppie medie come TT-88 foldano spesso: contro un range forte e con giocatori ancora da parlare, chiamare rende poco. Il CO contro UTG gioca quasi allo stesso modo (7,5% di 3-bet, 1,9% di call); contro l'apertura più larga dell'HJ sale all'8,4% di 3-bet, con più bluff A-x suited (A3s sempre, A7s e A8s spesso), e continua a chiamare pochissimo.",
   "Dal BTN il call diventa più frequente, perché la posizione è garantita e dietro restano solo i bui. Contro UTG il BTN 3-betta circa il 7,5% e chiama il 3,3%: mani come AJs (sempre), KQs, JJ e TT chiamano più spesso di quanto rilancino. Contro l'HJ sale all'8,8% di 3-bet e al 3,4% di call, aggiungendo bluff come A7s, A2s e K7s e qualche 3-bet con AJo e KJo. Contro il CO la 3-bet sale all'11,3% e il call scende al 2,7%: gli A-x suited bassi (A6s, A4s-A2s) e mani come AJo, KJo e QQ vanno sempre in 3-bet, e anche JJ quasi sempre."
  ],
  "esempio": null
 },
 {
  "id": "p-3bet-sb",
  "title": "3-bet dal piccolo buio (full 3-bet)",
  "modulo": "Preflop · 3-bet",
  "body": [
   "Dal piccolo buio si chiama poco: chiamare fuori posizione con il BB ancora da parlare rende poco. Il «full 3-bet» è la versione estrema, in cui ogni mano che continua lo fa con una 3-bet, senza call; il solver non lo gioca in modo puro ma ci va vicino, con un call tra il 2% e il 3% delle mani.",
   "Il range è più ampio di quello in posizione: valore (QQ+, AK, AQs, a volte TT-JJ) più bluff (A5s-A2s, suited connector, broadway suited), perché le mani medie non hanno un buon call. Dimensione fuori posizione: il solver usa 11 bb contro un'apertura da 2,5 bb, cioè circa 4,5 volte il rilancio.",
   "Contro le aperture dalle prime posizioni stringi molto: il range dell'avversario è più forte.",
   "Secondo il solver (3-bet a 11 bb): contro UTG il SB 3-betta circa il 6,6% delle mani e chiama il 2,9%; contro l'HJ il 7,9% e il 3,2%; contro il CO il 10,3% e il 2,3%; contro il BTN il 13,9% e il 2,2%. AA, KK, AK e A4s vanno sempre in 3-bet; contro le aperture più larghe si aggiungono QQ, KQo e A3s e, contro il CO, anche JJ; contro il BTN vanno sempre in 3-bet anche AQs, KQs, KJo, ATo e quasi tutti gli A-x suited. I call sono mani forti ma non premium che rendono di più vedendo il flop: AQs, AJs e JJ contro UTG; AJs, KQs e TT contro l'HJ; ATs (sempre) e coppie medie come 99 contro il CO; ATs, A9s e metà delle volte 99 e 77 contro il BTN. Coppie basse e suited connesse foldano spesso."
  ],
  "esempio": null
 },
 {
  "id": "p-react-3bet",
  "title": "Reagire a una 3-bet dopo aver aperto: le tre scelte",
  "modulo": "Preflop · Reazioni alle 3-bet",
  "body": [
   "Quando apri e qualcuno ti fa 3-bet hai tre scelte: 4-bet, call o fold. Decidi in base alla posizione (sei in posizione dopo il flop?), al tipo di avversario che 3-betta e alla forza della mano.",
   "Il 4-bet è di valore (AA, KK, QQ, AK) con qualche bluff a basso costo (A5s, A4s) che blocca le mani forti dell'avversario. Il call è per mani che giocano bene postflop e hanno equity contro il range del 3-bettor (coppie medie, Assi suited, broadway suited). Il resto folda.",
   "Non puoi foldare troppo: se foldi sempre ai 3-bet, l'avversario guadagna 3-bettando con qualsiasi mano. Come ordine di grandezza, continui con il 40-55% del range di apertura se sei in posizione, molto meno se sei fuori. Le tabelle dell'area Preflop mostrano ogni caso."
  ],
  "esempio": null
 },
 {
  "id": "p-oop-vs-3bet",
  "title": "Fuori posizione contro una 3-bet in posizione",
  "modulo": "Preflop · Reazioni alle 3-bet",
  "body": [
   "Se apri e il 3-bet arriva da un giocatore che avrà posizione su di te (per esempio apri HJ o CO e ti 3-betta il bottone), giochi fuori posizione per il resto della mano: è lo spot più scomodo.",
   "Il range si stringe: 4-bet di valore (AA-QQ, AK) con pochi bluff (A5s), call solo con le mani che giocano bene anche senza posizione (coppie, Assi suited forti) e fold molto più di quando hai la posizione. Le mani offsuit marginali (KQo, AJo, ATo) conviene foldarle: rendono male e sono spesso dominate.",
   "Dimensione del 4-bet fuori posizione: circa 2,2-2,5 volte il 3-bet (22-25 bb)."
  ],
  "esempio": null
 },
 {
  "id": "p-utgmp-3bet",
  "title": "UTG e posizioni centrali contro i 3-bet dei blind",
  "modulo": "Preflop · Reazioni alle 3-bet",
  "body": [
   "Quando apri da UTG o HJ e ti 3-betta uno dei blind sei in posizione dopo il flop, ma il tuo range di apertura è forte e quello del blind (che 3-betta di rado contro le posizioni iniziali) è ancora più forte.",
   "Continui con circa metà del range: 4-bet con AA-QQ e AK (più A5s), call con JJ-99, AQs, AJs e KQs, fold tutto il resto, comprese le suited più deboli e le offsuit marginali. Contro un blind che 3-betta molto puoi chiamare e 4-bettare di più."
  ],
  "esempio": null
 },
 {
  "id": "p-co-3bet",
  "title": "CO contro i 3-bet dei blind",
  "modulo": "Preflop · Reazioni alle 3-bet",
  "body": [
   "Dal CO hai un range più ampio e i blind hanno più bluff nel loro 3-bet (rubano di più): puoi continuare con più mani e aggiungere qualche 4-bet bluff.",
   "In pratica: 4-bet con AA-QQ, AK e A5s-A4s; call con JJ-88, AQs, AJs, ATs, KQs, KJs, QJs, JTs e qualche suited connector; fold il resto. Se il blind folda molto ai 4-bet, aggiungi qualche bluff."
  ],
  "esempio": null
 },
 {
  "id": "p-btn-3bet",
  "title": "BTN contro il 3-bet dei blind",
  "modulo": "Preflop · Reazioni alle 3-bet",
  "body": [
   "Dal bottone apri il range più largo, quindi i blind 3-bettano spesso per rubare: devi difenderti con una frazione ampia del tuo range, altrimenti qualsiasi 3-bet diventa +EV per l'avversario.",
   "Hai posizione postflop: puoi chiamare con molte mani (coppie, Assi suited, broadway, suited connector) e fare 4-bet di valore e di bluff (A5s-A3s). Contro avversari che 3-bettano troppo, allarga i call e i 4-bet.",
   "Fold con le offsuit deboli (K-x e Q-x) e con le suited più scollegate."
  ],
  "esempio": null
 },
 {
  "id": "p-sb-3bet",
  "title": "SB contro il 3-bet del BB",
  "modulo": "Preflop · Reazioni alle 3-bet",
  "body": [
   "Se apri dal piccolo buio e il BB fa 3-bet, sei fuori posizione contro un giocatore che ha già visto il tuo range largo: chiamare con mani marginali rende poco.",
   "Il solver (3-bet del BB a 10,5 bb, 4-bet a 22 bb) continua con circa un terzo del range di rilancio (circa il 26% in 4-bet e il 9% in call), perché il BB 3-betta molto largo. Fa 4-bet con un range ampio di valore: tutte le coppie da AA a TT, AK, AQ, AJo, ATo e KQo, più bluff con blocker come A6s, A4s, A3s e Q9s. Chiama con mani suited che giocano bene fuori posizione (AJs, ATs, A9s, KQs, K9s, QJs, JTs) e per lo più con le coppie medie da 88 a 55. Folda la maggior parte delle offsuit e delle suited deboli.",
   "Il risultato è una strategia aggressiva: con la 4-bet invece del call il SB evita di giocare molti piatti fuori posizione con mani medie. Contro un BB che 3-betta poco, la stessa tabella va stretta: meno bluff in 4-bet e meno call con le mani marginali."
  ],
  "esempio": null
 },
 {
  "id": "p-4bet-ip",
  "title": "Difesa in posizione contro una 4-bet",
  "modulo": "Preflop · Reazioni alle 4-bet",
  "body": [
   "Se hai fatto 3-bet in posizione e ti fanno 4-bet, a 100bb la scelta è quasi sempre tra 5-bet all-in, call e fold: lo stack rimasto è corto rispetto al piatto (SPR basso).",
   "5-bet all-in con AA, KK e AKs; call con QQ, JJ e AKo (e a volte TT o AQs contro 4-bet molto larghe); fold con tutti i bluff e le mani medie. Contro un avversario che 4-betta pochissimo, folda anche QQ e AKo.",
   "Un 4-bet da un avversario sconosciuto ai limiti bassi è quasi sempre una mano molto forte: stringi."
  ],
  "esempio": null
 },
 {
  "id": "p-4bet-oop",
  "title": "Difesa fuori posizione contro una 4-bet",
  "modulo": "Preflop · Reazioni alle 4-bet",
  "body": [
   "Fuori posizione conviene essere ancora più selettivi: giocare un piatto grande senza posizione è costoso, e il 4-bet in genere arriva da un range forte.",
   "5-bet all-in con AA, KK e AKs; call con QQ e AKo; fold il resto, compreso JJ, salvo letture sull'avversario. I bluff del 3-bet (A5s, suited connector) vanno abbandonati."
  ],
  "esempio": null
 },
 {
  "id": "p-bb-rfi",
  "title": "Difesa del grande buio contro un RFI",
  "modulo": "Preflop · Difesa del BB",
  "body": [
   "Nel grande buio hai già 1 big blind nel piatto e il prezzo migliore: per chiamare un raise da 2,5 bb ti servono 1,5 bb per vincere 4,0 (e di più se c'è un caller), quindi basta circa il 27% di equity. Per questo si difendono molte mani.",
   "La difesa si allarga man mano che l'apertura è di una posizione più tarda. Tra 3-bet e call: secondo il solver circa il 23% contro UTG (5,1% di 3-bet e 17,6% di call) il 26% contro l'HJ (7% e 19,2%) il 31,5% contro il CO (8,9% e 22,6%) e il 39,5% contro il bottone (13% e 26,5%); contro il rilancio a 3,5 bb del piccolo buio, secondo il solver, circa il 43% (17,5% di 3-bet e 25,5% di call).",
   "Il problema è giocare fuori posizione: chiama con mani che realizzano bene la loro equity (suited, connesse, coppie) e folda le offsuit deboli. Il resto del range va in 3-bet (vedi le voci seguenti)."
  ],
  "esempio": null
 },
 {
  "id": "p-bb-depol",
  "title": "Quando 3-bettare depolarizzato dal grande buio",
  "modulo": "Preflop · Difesa del BB",
  "body": [
   "Come regola il BB 3-betta polarizzato (valore più bluff con blocker). Contro avversari che chiamano troppo e foldano poco ai 3-bet conviene invece depolarizzare: meno bluff, più mani di valore e mani forti (AQ, KQs, JJ, TT).",
   "Segnali: avversari con bassa percentuale di fold to 3-bet, tavoli in cui tutti difendono molto, posizioni in cui i bluff A5s-A2s non guadagnano perché nessuno folda. In questi spot si 3-betta di valore e si chiama con il resto."
  ],
  "esempio": null
 },
 {
  "id": "p-bb-pol",
  "title": "3-bet polarizzata del BB (contro UTG/MP, CO, BTN, SB)",
  "modulo": "Preflop · Difesa del BB",
  "body": [
   "La 3-bet polarizzata del grande buio ha due parti: valore (AA-QQ, AK) e bluff con blocker (A5s-A2s, a volte suited connector), mentre le mani medie vengono chiamate. Dimensione fuori posizione: il solver usa size grandi, 13,5 bb contro un'apertura da 2,5 bb da qualsiasi posizione (oltre 5 volte il rilancio) e 10,5 bb contro il rilancio a 3,5 bb del SB.",
   "Cambia con la posizione dell'aprente. Contro UTG il solver 3-betta solo circa il 5% delle mani, ma in modo molto polarizzato: valore stretto (AA, KK, AKs sempre, AKo spesso, QQ solo il 23% delle volte) e una quota alta di bluff suited con blocker (A6s, A4s-A2s, K7s-K5s, K2s, Q9s). Le mani forti ma non premium (AQs, AJs, KQs, JJ, TT) chiamano. Contro il CO il solver sale a circa il 9% di 3-bet: QQ e JJ diventano sempre 3-bet, e i bluff si allargano a K3s, K2s e Q6s (sempre) e agli A-x offsuit bassi come A5o-A3o. Contro il bottone il solver 3-betta circa il 13%: valore ampio (AA-TT, AK, AQs, spesso AQo e KQs) e bluff soprattutto con le suited più basse di ogni colore alto (K2s e Q2s sempre, spesso K3s, Q5s, J5s e T6s) e con offsuit come A5o, A4o e KJo. Gli A-x suited invece chiamano tutti: contro il range largo del bottone giocano bene il flop. Contro il piccolo buio il più largo, perché apre il 40-45% delle mani.",
   "I bluff migliori sono quelli che bloccano le mani migliori dell'avversario e hanno qualche equity se chiamati (A5s, A4s)."
  ],
  "esempio": null
 },
 {
  "id": "p-squeeze",
  "title": "Squeeze",
  "modulo": "Preflop · Difesa del BB",
  "body": [
   "Lo squeeze è una 3-bet fatta dopo che un giocatore ha rilanciato e almeno uno ha chiamato. Nel piatto c'è denaro «morto» (il call), quindi la 3-bet guadagna più spesso: il primo giocatore deve foldare o affrontare un range forte, e il caller, che ha mostrato debolezza (range cappato), folda molto.",
   "Dimensione: più grande di una 3-bet normale (circa 4 volte il rilancio più 1 big blind per ogni caller: 12-14 bb contro un rilancio da 2,5 bb e un call). Il range è polarizzato: valore (AA-JJ, AK, AQs) più bluff con blocker (A5s-A2s).",
   "Dal grande buio contro bottone e piccolo buio la fold equity è alta, perché due avversari hanno già investito. Contro un avversario molto sticky (chiama sempre) riduci i bluff."
  ],
  "esempio": null
 },
 {
  "id": "post-cb-ip",
  "title": "C-bet in posizione: BTN contro BB",
  "modulo": "Postflop · Accenni",
  "body": [
   "Nel piatto con un solo rilancio tra bottone e grande buio, il BTN arriva al flop con più mani forti nelle carte alte (AA-TT, gli A-x e i K-x migliori, che il BB avrebbe 3-bettato), mentre il BB ha più carte basse e medie e più mani di forza media. Chi ha il vantaggio di range su un board può puntare spesso; chi ha più mani fortissime (nut advantage) può puntare grande.",
   "Board alti e asciutti (A-7-2, K-8-3 di semi diversi): il BTN punta piccolo (25-33% del piatto) con frequenza molto alta, anche con mani deboli, perché il BB ha molte mani che non possono continuare. Board medi e collegati (8-7-6, T-9-7 con progetto colore): il BB colpisce di più, quindi il BTN punta meno spesso e più grande (66-75%) con un range polarizzato, mani forti e progetti, mentre le mani medie fanno check.",
   "In posizione puoi fare check con molte mani di forza media senza perdere troppo: vedi il turn gratis e decidi con più informazioni. La c-bet in posizione non è automatica: il check fa parte della strategia e protegge le mani che giocano male contro un check-raise."
  ],
  "esempio": "BTN apre 2,5 bb, BB chiama: piatto 5,5 bb. Su K♠7♦2♣ il BTN punta circa 1,8 bb (un terzo) con quasi tutto il range. Su 8♥7♥6♣ fa check con molte overcard e coppie medie e punta 3,5-4 bb con set, doppie coppie, overpair e progetti forti."
 },
 {
  "id": "post-cb-3bet-oop",
  "title": "C-bet nei piatti 3-bet fuori posizione: SB contro BTN",
  "modulo": "Postflop · Accenni",
  "body": [
   "Quando il piccolo buio 3-betta il bottone e viene chiamato, il SB ha il range più forte (le mani migliori del BTN avrebbero 4-bettato) ma gioca fuori posizione. Il rapporto tra stack e piatto (SPR) è basso, intorno a 4: con top pair buona o meglio si gioca per tutto lo stack, e bastano tre puntate di circa metà piatto per arrivare all-in al river.",
   "Su board con A o K il vantaggio del SB è grande: c-bet piccola (25-33%) molto frequente. Su board bassi e collegati (7-6-5, 8-6-4) il range di call del BTN, pieno di coppie medie e suited connector, colpisce bene: il SB fa più check, punta più grande con overpair e progetti forti e accetta di non puntare con AK o AQ senza coppia.",
   "Fuori posizione il check non è una resa, a patto che il range che fa check contenga anche mani forti (overpair che fanno check-call o check-raise): così il BTN non può puntare liberamente ogni volta che il SB fa check."
  ],
  "esempio": "SB 3-betta a 11 bb, BTN chiama: piatto 23 bb, stack residui 89 bb (SPR 3,9). Tre puntate di circa il 53% del piatto (circa 12 bb, 25 bb e 52 bb) mettono tutto lo stack nel piatto."
 },
 {
  "id": "post-cb-reg",
  "title": "C-bet contro un regular",
  "modulo": "Postflop · Accenni",
  "body": [
   "Contro un regular (giocatore abituale, che studia) la base è la strategia teorica: frequenze e size che dipendono dal board, non dalla mano che hai. Un regular nota chi punta sempre al flop e reagisce con più float e check-raise; chi c-betta quasi ogni flop con una size unica diventa facile da sfruttare.",
   "Gli aggiustamenti partono dalle statistiche (vedi Analisi del tavolo). Se folda contro la c-bet più della media, punta più spesso, anche con mani senza equity. Se fa check-raise spesso, punta meno mani deboli che non reggono il raise e tieni mani buone nel range di check. Se chiama molto il flop ma folda spesso al turn, la seconda puntata guadagna.",
   "Scegli la size in base al board, non alla forza della mano: contro un regular una size che cambia con la mano diventa un tell."
  ],
  "esempio": null
 },
 {
  "id": "post-cb-fish",
  "title": "C-bet contro un fish",
  "modulo": "Postflop · Accenni",
  "body": [
   "Un fish (giocatore occasionale e perdente) commette errori grandi e prevedibili. Il più comune è chiamare troppo: in quel caso si bluffa meno, si punta di valore più spesso e più sottile (top pair con kicker debole, a volte seconda coppia) e si usano size più grandi con le mani forti, perché paga comunque.",
   "La c-bet piccola con tutto il range funziona contro chi difende in modo equilibrato; contro chi chiama con qualsiasi coppia o progetto non porta fold. Meglio separare: le mani di valore puntano, le mani deboli senza equity fanno check e rinunciano.",
   "Alcuni fish giocano al contrario, «fit or fold»: foldano quando non colpiscono il flop. Contro di loro la c-bet piccola con frequenza altissima rende, ma ogni loro call o raise va preso sul serio: di solito hanno colpito."
  ],
  "esempio": "Su Q♦8♣3♠ con K♥Q♣ contro un fish che chiama troppo: punta due terzi del piatto o più su tutte e tre le street. Con A♠5♠ senza coppia contro lo stesso giocatore: check, non c'è fold equity da sfruttare."
 },
 {
  "id": "post-3way",
  "title": "Gioco in 3-way",
  "modulo": "Postflop · Accenni",
  "body": [
   "Con tre giocatori al flop serve un range più forte per puntare: una mano che vale la c-bet contro un avversario spesso è solo nella media contro due. Le frequenze di c-bet scendono molto e si punta soprattutto con mani di valore chiaro e progetti forti.",
   "I bluff rendono meno perché devono foldare entrambi gli avversari. Anche se ciascuno folda abbastanza da solo, insieme foldano molto meno spesso: servono mani con equity (progetti di colore e di scala, overcard con backdoor), non bluff puri.",
   "Conta la posizione relativa. Il giocatore in mezzo è nella situazione peggiore, perché dopo di lui può ancora rilanciare qualcuno: per chiamare una puntata da lì serve una mano più forte che heads-up. Le mani di valore puntano anche per protezione, perché con due avversari è più probabile che uno abbia un progetto."
  ],
  "esempio": "Punti due terzi del piatto: un bluff puro va in pari se folda almeno il 40% delle volte. Se ciascuno dei due avversari folda il 60%, foldano entrambi circa il 36% delle volte (0,6 × 0,6, se decidono in modo indipendente): il bluff perde, anche se contro ciascuno da solo sarebbe in profitto."
 },
 {
  "id": "post-raise-turn",
  "title": "Raise al turn",
  "modulo": "Postflop · Accenni",
  "body": [
   "Il raise al turn arriva quando i range si sono già ristretti e il piatto è grande, e di solito prepara un all-in al river. In teoria si rilancia con mani molto forti (doppia coppia, set, scala, colore) e con semi-bluff che hanno molta equity (progetti combinati, progetti che bloccano le mani migliori dell'avversario).",
   "Gli spot tipici sono due: il BB che ha chiamato la c-bet al flop e fa check-raise al turn, e chi ha chiamato il flop in posizione e rilancia la seconda puntata. Dimensione: circa 3 volte la puntata, o comunque tale da lasciare uno stack che entra con una puntata ragionevole al river.",
   "Come tendenza della popolazione ai limiti bassi e medi, i raise al turn sono quasi sempre di valore: in questo spot si bluffa poco. Contro un avversario sconosciuto si può quindi foldare più di quanto suggerirebbe la teoria, anche con top pair o overpair, e conviene rilanciare in bluff solo con progetti forti. Da verificare con le statistiche dei singoli avversari."
  ],
  "esempio": null
 },
 {
  "id": "post-sizing",
  "title": "Sizing postflop: piccolo, grande, overbet",
  "modulo": "Postflop · Accenni",
  "body": [
   "La size si sceglie per il range, non per la singola mano. Puntata piccola (25-33%): quando hai il vantaggio di range ma non molte più mani fortissime dell'avversario, su board statici, che cambiano poco con il turn. Permette di puntare con molte mani, anche medie, rischiando poco.",
   "Puntata grande (66-100%): quando hai più mani fortissime dell'avversario e su board dinamici, dove le carte successive possono cambiare molto. Il range che punta diventa polarizzato, mani forti e bluff, mentre le mani medie fanno check. Overbet (oltre il 100%): quando l'avversario ha un range cappato, senza mani molto forti, e tu le hai.",
   "Al river la size decide quanti bluff puoi avere: perché l'avversario sia indifferente tra call e fold, la quota di bluff nel range che punta è puntata ÷ (piatto + 2 × puntata). Mezzo piatto: 25%; due terzi: circa 29%; piatto pieno: 33%; doppio piatto: 40%. Prima del river conta l'SPR: scegli size che portino lo stack nel piatto entro il river con le mani che vogliono andare all-in (size geometrica)."
  ],
  "esempio": "Piatto 10 bb, stack 30 bb (SPR 3): tre puntate di circa il 46% del piatto (4,6 bb, poi 8,7 bb, poi 16,7 bb) portano tutto lo stack nel piatto al river."
 },
 {
  "id": "s-ip-bb",
  "title": "Albero di size: IP contro BB, piatto con un solo rilancio",
  "modulo": "Postflop · Albero di size",
  "body": [
   "Flop, tre rami: check; puntata piccola (25-33%) su board alti e asciutti, con frequenza alta; puntata grande (66-75%) su board medi e collegati, con range polarizzato. Su board accoppiati e monocolore prevale la puntata piccola.",
   "Turn dopo una c-bet piccola chiamata: il range del BB si è rafforzato, quindi si punta meno spesso e più grande (66-100%), con mani di valore e progetti; sulle carte che favoriscono chi ha aperto (A e K) diventa possibile l'overbet. Turn dopo un check al flop: il BB punta spesso (probe bet); se fa check, chi ha aperto punta con frequenza media, perché il range del BB che fa check due volte è debole.",
   "River: le size si polarizzano. Valore e bluff con 75% o piatto pieno, overbet quando il range dell'avversario è cappato; puntata piccola (25-33%) per il valore sottile, con mani che vogliono essere pagate da mani peggiori ma non reggono un raise."
  ],
  "esempio": null
 },
 {
  "id": "s-3bet-ip",
  "title": "Albero di size: piatto 3-bet in posizione contro EP/CO",
  "modulo": "Postflop · Albero di size",
  "body": [
   "Hai 3-bettato in posizione l'apertura di un giocatore in early position o del CO, e lui ha chiamato. Il suo range di call è stretto e compatto: coppie medie (77-JJ), A-x e K-x suited forti, a volte AQ. Il piatto è intorno ai 17-20 bb con stack di circa 90 bb: SPR circa 5.",
   "Flop: su board con A o K, o comunque alti e asciutti, c-bet piccola (25-33%) molto frequente. Su board medi (9-8-5, T-8-6) il range di chi chiama colpisce bene con coppie e set: si punta meno, con size medie o grandi (50-66%), e mani come AK senza coppia fanno spesso check. Turn e river: size che portano lo stack all-in entro il river con le mani forti, di solito 66-100% del piatto.",
   "Contro EP il range di apertura è stretto e può contenere AA e KK che chiamano la 3-bet per nasconderle: le overpair basse (JJ, TT) valgono meno che contro il CO."
  ],
  "esempio": "CO apre 2,5 bb, BTN 3-betta a 8 bb, CO chiama: piatto 17,5 bb, stack 92 bb (SPR 5,3)."
 },
 {
  "id": "s-3bet-sb",
  "title": "Albero di size: piatto 3-bet SB contro BTN (fuori posizione)",
  "modulo": "Postflop · Albero di size",
  "body": [
   "Con SPR intorno a 4 l'albero è corto: flop, turn e river devono portare lo stack nel piatto con le mani di valore, e con puntate di circa metà piatto ci si arriva in tre street (vedi la voce sulla c-bet nei piatti 3-bet fuori posizione).",
   "Flop: c-bet piccola (25-33%) come size principale su board alti; check più frequente su board bassi e collegati, con qualche puntata grande (66-75%) su board dinamici con overpair e progetti. Turn: dopo una c-bet piccola chiamata si sale al 50-75%. Se il flop è andato check-check, al turn il SB punta spesso, perché il BTN che non ha puntato ha un range più debole.",
   "River: con SPR basso spesso resta un piatto o meno, quindi si va all-in con il valore e i bluff scelti, oppure si fa check con le mani da showdown. Evita le puntate piccole al river con mani medie: un all-in del BTN ti mette in una decisione difficile fuori posizione."
  ],
  "esempio": null
 },
 {
  "id": "s-3bet-bb",
  "title": "Albero di size: piatto 3-bet BB contro SB",
  "modulo": "Postflop · Albero di size",
  "body": [
   "È il piatto 3-bet in cui chi 3-betta dal buio gioca in posizione: il SB ha aperto e dopo il flop parla per primo. I range sono larghi da entrambe le parti (il SB rilancia circa il 35% delle mani e il BB 3-betta molto), quindi i vantaggi di range sono minori che negli altri piatti 3-bet.",
   "Il SB fa quasi sempre check al flop. Il BB punta spesso piccolo (25-33%) su board alti e su molti board medi; su board bassi e collegati, dove il SB ha più coppie e progetti, punta meno spesso e più grande. Al turn, con SPR intorno a 4, si passa a size grandi (66-100%) con mani forti e progetti.",
   "Contro un SB che fa check-raise spesso, riduci le puntate piccole con mani deboli e fai più check con le mani medie: in posizione puoi realizzare l'equity senza investire."
  ],
  "esempio": "SB apre 3,5 bb, BB 3-betta a 10,5 bb, SB chiama: piatto 21 bb, stack 89,5 bb (SPR circa 4,3)."
 },
 {
  "id": "s-bb-donk",
  "title": "Donk bet del BB",
  "modulo": "Postflop · Albero di size",
  "body": [
   "La donk bet è una puntata fuori posizione di chi ha chiamato il rilancio preflop, fatta prima che l'aggressore possa fare la c-bet. In teoria il BB la usa poco al flop: chi ha aperto ha il range più forte, e il check gli lascia l'iniziativa senza svantaggi per il BB.",
   "Diventa sensata sui board che favoriscono il BB: bassi e collegati (6-5-4, 7-5-3, 8-6-5), dove ha più doppie coppie, set e scale di chi ha aperto, soprattutto contro aperture da UTG o HJ, che contengono poche mani basse connesse. Size piccola (20-33%) e range misto. Più comune è la donk al turn, quando dopo il call della c-bet esce una carta che completa le scale o i colori del BB.",
   "Nella pratica molti giocatori donkano con mani medie o progetti per «vedere dove sono». È un segnale da sfruttare rilanciando o chiamando in posizione; la statistica di riferimento è la donk bet dell'HUD (macroarea 4)."
  ],
  "esempio": null
 },
 {
  "id": "hud-gen",
  "title": "Statistiche generali: VPIP, PFR, 3-bet, squeeze",
  "modulo": "Analisi del tavolo · HUD",
  "body": [
   "VPIP: percentuale di mani in cui il giocatore mette soldi nel piatto di sua volontà preflop, chiamando o rilanciando (i bui obbligatori non contano). PFR: percentuale di mani in cui rilancia preflop. La differenza tra le due (gap) dice quanto chiama: gap piccolo, entra quasi sempre rilanciando; gap grande, chiama molto ed è passivo.",
   "Valori indicativi per il 6-max online a 100bb: regular 22-27 di VPIP e 18-23 di PFR; roccia sotto 15/12; fish oltre 35 con un gap superiore a 10; balena oltre 55. 3-bet: percentuale di volte che rilancia quando affronta un'apertura; un regular sta di solito tra 5% e 9% complessivo, sotto il 4% 3-betta quasi solo mani premium, sopra l'11% ha molti bluff. Squeeze: la 3-bet dopo un'apertura e un call, da leggere allo stesso modo ma su un campione molto più piccolo.",
   "Il campione si misura in occasioni, non in mani. VPIP e PFR sono già indicativi dopo 50-100 mani, perché ogni mano è un'occasione; la 3-bet richiede qualche centinaio di mani; squeeze e statistiche per posizione migliaia, perché lo spot capita di rado. Con un campione piccolo la statistica è un indizio, non una lettura."
  ],
  "esempio": "Giocatore 45/8 dopo 200 mani: entra in quasi una mano su due ma rilancia raramente, quindi chiama aperture e limpa. Contro di lui rilancia di valore più largo e bluffa poco."
 },
 {
  "id": "hud-wtsd",
  "title": "WTSD, W$SD e W$WSF",
  "modulo": "Analisi del tavolo · HUD",
  "body": [
   "WTSD (went to showdown): quanto spesso arriva allo showdown quando vede il flop. W$SD (won money at showdown): quanto spesso vince quando arriva allo showdown. W$WSF (won when saw flop): quanto spesso vince il piatto dopo aver visto il flop, con o senza showdown.",
   "Valori indicativi per un regular: WTSD 25-30%, W$SD 50-55%, W$WSF 45-50%. WTSD alto (oltre 32-35%) con W$SD basso (sotto 47%): chiama troppo fino al river, quindi value bet sottili e niente bluff. WTSD basso (sotto 22%) con W$SD alto: arriva allo showdown solo con mani forti, quindi folda troppo ai turn e river; bluffa di più e rispetta le sue puntate grandi.",
   "W$WSF serve a leggere le altre due. Basso con WTSD alto: paga e perde, il profilo del calling station. Basso con WTSD basso: abbandona troppi piatti, il profilo «fit or fold». Alto: vince molti piatti senza arrivare allo showdown, quindi è aggressivo. W$SD si stabilizza lentamente: con meno di 50-100 showdown è quasi solo rumore."
  ],
  "esempio": null
 },
 {
  "id": "hud-cbet",
  "title": "Statistiche c-bet",
  "modulo": "Analisi del tavolo · HUD",
  "body": [
   "C-bet flop: percentuale di volte che l'aggressore preflop punta al flop. Si legge insieme alla c-bet al turn (seconda barrel) e al river, e separando piatti con un solo rilancio e piatti 3-bet, in posizione e fuori posizione: gli HUD moderni le mostrano divise.",
   "Valori indicativi: c-bet flop 55-70% (più alta per chi usa size piccole), turn 45-55%. C-bet flop alta e turn bassa: punta il flop con tutto e si arrende al turn, quindi chiama il flop in posizione più largo e punta quando fa check al turn. C-bet flop bassa (sotto il 45%): punta quasi solo quando colpisce, quindi folda le mani deboli contro la sua c-bet e attacca i suoi check. Alta su tutte le street: aggressivo, chiama più largo con mani da bluff-catch.",
   "Confronta la c-bet in posizione con quella fuori posizione: chi c-betta fuori posizione quanto in posizione non adatta la strategia allo spot, e di solito ha troppi bluff fuori posizione."
  ],
  "esempio": "C-bet flop 80%, c-bet turn 30%: se hai chiamato la sua c-bet in posizione e al turn fa check, punta con quasi tutto il range."
 },
 {
  "id": "hud-foldcb",
  "title": "Fold contro c-bet",
  "modulo": "Analisi del tavolo · HUD",
  "body": [
   "Percentuale di volte che il giocatore folda contro una c-bet, al flop e al turn. Valori indicativi al flop: 40-50%.",
   "Sopra il 55% folda troppo: c-betta con frequenza alta anche senza equity, e una size piccola basta. Sotto il 35% chiama troppo: c-betta di valore e con semi-bluff, quasi niente bluff puri. Fold al turn alto dopo il call al flop: chiama il flop per vedere una carta e poi molla, quindi la seconda barrel guadagna.",
   "Riferimento teorico: contro una puntata di un terzo del piatto bisogna difendere circa il 75% delle volte (fold 25%), contro mezzo piatto circa il 67% (fold 33%); la formula è piatto ÷ (piatto + puntata). La statistica dell'HUD mescola però tutte le size e tutte le posizioni: leggila per spot quando il campione lo permette."
  ],
  "esempio": null
 },
 {
  "id": "hud-missed",
  "title": "Bet contro un c-bet mancato",
  "modulo": "Analisi del tavolo · HUD",
  "body": [
   "Quando l'aggressore preflop fa check al flop invece di c-bettare, questa statistica dice quanto spesso l'avversario punta. In posizione è una float bet (stab); al turn, dopo un flop check-check, la puntata fuori posizione si chiama probe bet.",
   "Un regular in posizione punta spesso dopo il check dell'aggressore, intorno alla metà delle volte o più, perché un range che fa check è più debole. Statistica alta (oltre 60-65%): attacca ogni check, quindi fai check-raise e check-call più larghi e ogni tanto fai check con mani forti per incassare. Statistica bassa: punta solo quando ha qualcosa, quindi le sue puntate sono credibili e puoi fare check con mani medie per controllare il piatto.",
   "Conta perché protegge il tuo range di check: contro chi punta sempre dopo il tuo check, non c-bettare non vuol dire rinunciare al piatto."
  ],
  "esempio": null
 },
 {
  "id": "hud-raisecb",
  "title": "Raise contro c-bet",
  "modulo": "Analisi del tavolo · HUD",
  "body": [
   "Percentuale di volte che il giocatore rilancia la c-bet al flop: check-raise se è fuori posizione, raise se è in posizione. Valori indicativi: intorno al 10%.",
   "Alta (oltre il 15-18%): rilancia molti bluff e progetti, quindi c-betta meno mani deboli, chiama il raise più largo con mani buone e rilancia di nuovo con le mani forti. Bassa (sotto il 5-6%): il suo raise è quasi sempre forte, quindi folda mani come top pair con kicker debole e c-betta più liberamente, perché non vieni punito.",
   "Leggila per tipo di piatto: un check-raise in un piatto 3-bet a SPR basso spesso vale tutto lo stack, mentre nel piatto con un solo rilancio può essere un semi-bluff. Per il turn vedi la voce Raise al turn."
  ],
  "esempio": null
 },
 {
  "id": "hud-donk",
  "title": "Donk bet e limp",
  "modulo": "Analisi del tavolo · HUD",
  "body": [
   "Donk bet: percentuale di volte che il giocatore punta fuori posizione davanti all'aggressore preflop. Nei regular è bassa, sotto il 5-8% al flop; alta è un segnale tipico di fish, che spesso donka con mani medie o progetti (vedi Donk bet del BB). Si sfrutta rilanciando in posizione con mani di valore e qualche bluff, oppure chiamando e usando la posizione.",
   "Limp: entrare preflop chiamando il big blind senza rilanciare. I regular non fanno quasi mai open limp, se non dal piccolo buio in alcune strategie; un open limp frequente è un segnale di fish. Contro un limper si rilancia per isolarlo (iso raise) con un range più largo dell'apertura normale e una size più grande, circa 4-5 bb più 1 bb per ogni limper in più.",
   "Conta come continua dopo il limp. Limp-fold: isolalo con un range molto largo. Limp-call: isolalo di valore e gioca in posizione. Limp-raise: per molti fish è AA o KK, da rispettare."
  ],
  "esempio": null
 },
 {
  "id": "hud-reg",
  "title": "HUD contro regular",
  "modulo": "Analisi del tavolo · HUD",
  "body": [
   "Contro un regular le statistiche generali dicono poco: VPIP e PFR sono simili per tutti. Servono quelle per posizione e per spot: apertura per posizione (popup RFI), 3-bet e fold contro 3-bet per posizione (popup 3-bet), c-bet in posizione e fuori posizione e nei piatti 3-bet, fold contro c-bet, raise contro c-bet.",
   "Cerca le deviazioni dalla strategia di riferimento (le tabelle preflop dell'app e la teoria). Una deviazione è un leak sfruttabile solo se il campione è sufficiente: non cambiare strategia per una differenza di 2-3 punti su poche centinaia di mani.",
   "I regular si adattano e hanno anche loro un HUD su di te. Fai aggiustamenti mirati su un leak alla volta e ricontrollali: un exploit troppo evidente viene notato e punito."
  ],
  "esempio": "Regular con fold contro 3-bet dal CO al 70% su un campione ampio: 3-betta più largo contro le sue aperture dal CO, aggiungendo bluff come A5s-A2s e suited connector. Se il dato si basa su 30 occasioni, aggiusta di poco."
 },
 {
  "id": "hud-occ",
  "title": "HUD contro occasionali",
  "modulo": "Analisi del tavolo · HUD",
  "body": [
   "Contro un occasionale il campione è quasi sempre piccolo, poche decine o centinaia di mani. Usa le statistiche che si stabilizzano in fretta: VPIP, PFR, il gap tra le due e, se disponibili, l'aggressività (AF: puntate e rilanci diviso call; sotto 1 è passivo, un regular sta intorno a 2-3) e il WTSD.",
   "Classifica subito il profilo. VPIP alto e PFR basso: passivo, chiama troppo; value bet più larghe e più grandi, pochi bluff. VPIP alto e PFR alto: aggressivo, spesso maniaco; chiama più largo con mani da bluff-catch e lascialo puntare. VPIP basso: occasionale prudente, rispetta le sue puntate.",
   "Con pochi dati le statistiche postflop e per posizione sono rumore. Affianca le note: una mano vista allo showdown o un size tell valgono subito, mentre una percentuale su 8 occasioni no."
  ],
  "esempio": null
 },
 {
  "id": "hud-popup-rfi",
  "title": "Popup RFI",
  "modulo": "Analisi del tavolo · HUD",
  "body": [
   "Il popup RFI (raise first in) mostra quante volte il giocatore apre da ogni posizione quando tutti prima di lui hanno foldato. Per confronto, le tabelle dell'app aprono circa: UTG 17,5%, HJ 22%, CO 28%, BTN 40,5%, SB 35% di rilancio più 13% di limp. Sono valori del solver e pesano le mani miste.",
   "Chi apre molto più largo dalle prime posizioni ha range deboli: 3-betta di più e difendi più largo. Chi apre poco anche da CO e BTN ha range forti: difendi meno e 3-betta soprattutto di valore. Chi apre oltre il 50% dal BTN: 3-bet più larga dai bui e difesa del BB più ampia.",
   "Nello stesso popup c'è spesso il fold contro il furto (fold to steal) dei bui: se foldano oltre l'80-85%, apri più largo da CO e BTN quando sono loro nei bui. Ogni posizione capita una volta per giro, quindi servono diverse centinaia di mani prima che i dati per posizione siano affidabili."
  ],
  "esempio": null
 },
 {
  "id": "hud-popup-3b",
  "title": "Popup 3-bet",
  "modulo": "Analisi del tavolo · HUD",
  "body": [
   "Il popup 3-bet divide la 3-bet per posizione e contro la posizione di chi apre (per esempio BB contro BTN), e mostra fold contro 3-bet per posizione, 4-bet e fold contro 4-bet.",
   "Per confronto, secondo il solver le tabelle dell'app 3-bettano: dall'HJ il 7,4% contro UTG; dal CO il 7,5% contro UTG e l'8,4% contro l'HJ; dal BTN il 7,5% contro UTG, l'8,8% contro l'HJ e l'11,3% contro il CO; dal SB il 6,6%, il 7,9%, il 10,3% e il 13,9% contro UTG, HJ, CO e BTN; dal BB il 5,1%, il 7%, l'8,9% e il 13% contro UTG, HJ, CO e BTN e il 17,5% contro il SB. Chi 3-betta molto più di così in uno spot ha bluff: 4-betta di valore più largo, aggiungi qualche 4-bet bluff o chiama in posizione con mani che giocano bene. Chi 3-betta il 2-3% anche contro il BTN ha un range quasi solo premium: folda le mani marginali contro la sua 3-bet.",
   "Fold contro 3-bet: sopra il 60-65% puoi 3-bettare più bluff contro le sue aperture; sotto il 40% chiama o 4-betta troppo, quindi 3-betta di valore più largo e bluffa meno. Confronta con le modalità «Contro un rilancio» e «Reazione a 3-bet» della scheda Preflop."
  ],
  "esempio": null
 },
 {
  "id": "hud-notes",
  "title": "Sistema di note, sigle, timing e size tell",
  "modulo": "Analisi del tavolo · HUD",
  "body": [
   "Le note servono dove l'HUD non arriva: mani viste allo showdown e linee insolite. Una buona nota è breve e verificabile: spot, azione, size, mano mostrata, data. Usa sempre le stesse sigle (per esempio «xr» per check-raise, «3bp» per piatto 3-bet, «sd» per showdown) e un colore per ogni profilo del table score.",
   "Timing tell: online sono deboli e vanno usati con prudenza, perché molti giocano su più tavoli. Un call istantaneo spesso indica una mano media o un progetto (non ha considerato il rilancio); un rilancio dopo una lunga pausa può essere una mano forte o un bluff costruito. Annota solo i pattern che si ripetono.",
   "Size tell: utili soprattutto contro i fish, che spesso puntano grande con mani forti e piccolo con mani deboli o progetti; il min-bet è spesso debolezza. Un regular con size che cambiano in base alla forza della mano ha un leak da annotare."
  ],
  "esempio": "Nota tipo: «3bp SB vs BTN: flop x/c, turn xr 3x con 8♠7♠ (progetto) – nov 2026». Colore: regular con leak."
 },
 {
  "id": "ts-regforte",
  "title": "Regular forte",
  "modulo": "Analisi del tavolo · Table Score",
  "body": [
   "Statistiche vicine alla teoria e diverse per posizione: circa 22-26 di VPIP e 19-23 di PFR, 3-bet 7-10%, c-bet e fold contro c-bet equilibrati, WTSD 26-29% e W$SD sopra il 52%. Si adatta a te e ai tavoli.",
   "Contro di lui gioca la strategia di base, evita i piatti fuori posizione e non cercare exploit su campioni piccoli. Non è il giocatore da cui arriva il tuo profitto.",
   "Il table score assegna un peso a ogni avversario e somma i pesi per decidere se un tavolo vale la pena. Scala proposta: balena +3, fish +2, regular con leak +1, roccia 0, regular medio −1, regular forte −2, ibrido/bot −2. Con un totale di 0 o meno cerca un altro tavolo. Conta anche dove siedi: il fish va alla tua destra (parli dopo di lui), i regular aggressivi preferibilmente non subito alla tua sinistra. Peso del regular forte: −2."
  ],
  "esempio": "Tavolo da 6: due regular medi (−2), un fish (+2), una balena (+3) e una roccia (0): totale +3, tavolo buono. Se la balena se ne va il totale scende a 0: cambia tavolo."
 },
 {
  "id": "ts-regmedio",
  "title": "Regular medio",
  "modulo": "Analisi del tavolo · Table Score",
  "body": [
   "Statistiche complessive nella norma ma poco adattamento: gioca una strategia standard e prevedibile, c-betta spesso il flop e rinuncia facilmente al turn e al river, bluffa poco nelle ultime street.",
   "Contro di lui punta al turn e al river quando la sua linea mostra debolezza, e folda contro i suoi raise grandi: raramente sono bluff. Ruba i suoi bui quando li difende poco.",
   "Peso nel table score: −1. Un tavolo di soli regular medi non vale la pena; con un fish o una balena può andare bene."
  ],
  "esempio": null
 },
 {
  "id": "ts-regleak",
  "title": "Regular con leak",
  "modulo": "Analisi del tavolo · Table Score",
  "body": [
   "Gioca come un regular ma ha almeno un difetto chiaro e misurabile: fold contro 3-bet al 70%, c-bet flop all'85% con c-bet turn al 30%, WTSD al 35%, fold contro c-bet molto alto.",
   "Sfrutta quel leak e per il resto gioca standard. Annota nelle note il leak con il numero di occasioni, così sai quanto fidarti del dato e lo ricontrolli nel tempo.",
   "Peso nel table score: +1. Vale più di un regular medio solo finché il leak resta: se smette di commetterlo, torna a −1."
  ],
  "esempio": null
 },
 {
  "id": "ts-roccia",
  "title": "Roccia",
  "modulo": "Analisi del tavolo · Table Score",
  "body": [
   "Gioca pochissime mani: VPIP sotto 15, PFR vicino al VPIP, 3-bet sotto il 4%, WTSD basso e W$SD alto. Entra solo con mani forti e le gioca in modo prevedibile.",
   "Contro di lui ruba i bui spesso, folda contro la sua 3-bet e contro i suoi raise postflop con mani marginali, e bluffa quando mostra debolezza, perché molla le mani medie. Non pagare le sue puntate grandi: raramente bluffa.",
   "Peso nel table score: 0. Non è pericoloso ma da lui si guadagna poco, solo con i furti: un tavolo pieno di rocce rende lentamente."
  ],
  "esempio": null
 },
 {
  "id": "ts-bot",
  "title": "Ibrido / bot",
  "modulo": "Analisi del tavolo · Table Score",
  "body": [
   "Giocatori, o software, con una strategia molto vicina al solver: statistiche stabili e corrette su ogni campione, timing costante, nessun tilt, spesso molti tavoli e molte ore di gioco.",
   "Non ha leak evidenti da sfruttare: contro di lui si perde il vantaggio che hai sugli altri. Evita di giocare piatti con lui, soprattutto fuori posizione, e se è seduto alla tua sinistra valuta di cambiare tavolo.",
   "I bot sono vietati dalla maggior parte dei siti: se sospetti di giocare contro un software, segnalalo all'assistenza. Peso nel table score: −2."
  ],
  "esempio": null
 },
 {
  "id": "ts-fish",
  "title": "Fish",
  "modulo": "Analisi del tavolo · Table Score",
  "body": [
   "Giocatore occasionale e perdente: VPIP 35-50 con un gap ampio rispetto al PFR, WTSD alto, aggressività bassa, limp e donk bet frequenti. Il suo errore principale è chiamare troppo, prima e dopo il flop.",
   "Contro di lui isola i suoi limp preflop, cerca di giocare in posizione, punta di valore più largo e più grande e lascia stare i bluff elaborati: le linee che raccontano una storia funzionano solo contro chi le ascolta.",
   "Peso nel table score: +2. È il motivo principale per scegliere un tavolo: siediti con lui alla tua destra."
  ],
  "esempio": null
 },
 {
  "id": "ts-balena",
  "title": "Balena",
  "modulo": "Analisi del tavolo · Table Score",
  "body": [
   "Gioca quasi ogni mano (VPIP oltre 55) e perde molto per ogni 100 mani. Di solito chiama fino al river con qualsiasi coppia o progetto; una variante è il maniaco, che rilancia e punta senza criterio.",
   "Contro la balena passiva: isolala preflop con un range largo, value bet massime, nessun bluff. Contro il maniaco: lascialo puntare, chiama più largo con mani da bluff-catch e rilancia di valore. In entrambi i casi la varianza è alta: serve pazienza e un bankroll adeguato.",
   "Peso nel table score: +3. Un tavolo con una balena vale quasi sempre, anche con regular forti seduti."
  ],
  "esempio": null
 },
 {
  "id": "f-rake",
  "title": "Rake",
  "modulo": "Fondamenti",
  "body": [
   "Il rake è la commissione che il sito trattiene dai piatti per ospitare il gioco: nel cash game si gioca contro gli altri giocatori, e il rake è il modo in cui la room guadagna. Si definisce con due numeri: una percentuale del piatto, quasi sempre il 5%, e un cap, cioè un tetto massimo per mano, che cambia con lo stake, il numero di giocatori al tavolo e il sito. Di solito, se la mano finisce senza flop, il rake non si paga.",
   "Ai micro limiti il rake pesa molto di più che ai limiti alti. Il cap, espresso in big blind, è alto e non scatta quasi mai, quindi si paga la percentuale piena su ogni piatto con flop; ai limiti alti il cap scatta spesso e il rake in big blind diventa piccolo. Su PokerStars, dal 2024, il rake a NL2, NL5 e NL10 è del 5% (a NL2 prima era il 3,5%). Le strutture cambiano nel tempo e tra PokerStars.com e PokerStars.it: controlla la pagina del rake del sito.",
   "Il rake si misura nella stessa unità del win rate, big blind ogni 100 mani, e ai micro limiti è spesso più grande del profitto di un buon giocatore. È uno dei motivi per cui battere NL2-NL10 non è più facile di quanto sembri, nonostante avversari più deboli.",
   "Cosa cambia nel gioco: il rake colpisce i piatti piccoli con flop, quindi conviene evitare i call marginali preflop (soprattutto fuori posizione e nei piatti multiway), preferire il rilancio al limp o al call quando la scelta è vicina, perché i piatti vinti preflop non pagano rake, e stringere leggermente le mani al limite rispetto alle tabelle dell'app, calcolate con il rake di NL25. Molti siti restituiscono una parte del rake pagato (rakeback; su PokerStars il programma StarsRewards): per chi gioca molte mani ai micro limiti può fare la differenza tra andare in pari e vincere."
  ],
  "esempio": "A NL2 un piatto da 20 bb vale 40 centesimi: il 5% sono 2 centesimi, cioè 1 big blind. Se vinci 10 piatti così ogni 100 mani paghi circa 10 bb/100 di rake, più del win rate tipico di un buon giocatore a quel livello."
 }
];

export const MAP: Area[] = [
 {
  "id": "m1",
  "title": "Macroarea 1 · Fondamenti: concetti di base",
  "color": "#3E6353",
  "modules": [
   {
    "id": "m1-base",
    "title": "Concetti di base",
    "topics": [
     {
      "id": "comb",
      "label": "Numero di combinazioni (offsuit, suited, pair)",
      "entries": [
       "f-comb"
      ]
     },
     {
      "id": "equity",
      "label": "Equity e fold equity",
      "entries": [
       "f-equity"
      ]
     },
     {
      "id": "ev",
      "label": "Expected Value (EV)",
      "entries": [
       "f-ev"
      ]
     },
     {
      "id": "blockers",
      "label": "Blockers",
      "entries": [
       "f-blockers"
      ]
     },
     {
      "id": "potodds",
      "label": "Pot odds",
      "entries": [
       "f-potodds"
      ]
     },
     {
      "id": "oddsnot",
      "label": "Notazione delle odds",
      "entries": [
       "f-oddsnot"
      ]
     },
     {
      "id": "mdf",
      "label": "Minimum Defense Frequency (MDF)",
      "entries": [
       "f-mdf"
      ]
     },
     {
      "id": "rule24",
      "label": "Regola del 2 e del 4",
      "entries": [
       "f-rule24"
      ]
     },
     {
      "id": "depol",
      "label": "Range depolarizzato",
      "entries": [
       "f-depol"
      ]
     },
     {
      "id": "pol",
      "label": "Range polarizzato",
      "entries": [
       "f-pol"
      ]
     },
     {
      "id": "capped",
      "label": "Range cappato",
      "entries": [
       "f-capped"
      ]
     },
     {
      "id": "condensed",
      "label": "Range condensato",
      "entries": [
       "f-condensed"
      ]
     },
     {
      "id": "rake",
      "label": "Rake",
      "entries": [
       "f-rake"
      ]
     }
    ]
   }
  ]
 },
 {
  "id": "m2",
  "title": "Macroarea 2 · Preflop",
  "color": "#C9A24B",
  "modules": [
   {
    "id": "mod1",
    "title": "Modulo 1 · Unopened",
    "topics": [
     {
      "id": "u-wizard",
      "label": "Unopened Wizard 2,5x",
      "entries": [
       "p-open"
      ]
     },
     {
      "id": "u-nl50",
      "label": "Unopened NL50 exploit 2,5x",
      "entries": [
       "p-exploit"
      ]
     },
     {
      "id": "u-sb",
      "label": "Unopened Small Blind 3x",
      "entries": [
       "p-sbopen"
      ]
     }
    ]
   },
   {
    "id": "mod2",
    "title": "Modulo 2 · 3-bet",
    "topics": [
     {
      "id": "b3-ip",
      "label": "3-bet in posizione",
      "entries": [
       "p-3bet-ip"
      ]
     },
     {
      "id": "b3-sb",
      "label": "Full 3-bet dal piccolo buio",
      "entries": [
       "p-3bet-sb"
      ]
     }
    ]
   },
   {
    "id": "mod3",
    "title": "Modulo 3 · Reazioni alle 3-bet",
    "topics": [
     {
      "id": "r3-oop",
      "label": "Reazione OOP contro una 3-bet IP",
      "entries": [
       "p-react-3bet",
       "p-oop-vs-3bet"
      ]
     },
     {
      "id": "r3-utgmp",
      "label": "Difesa UTG/MP contro i blind",
      "entries": [
       "p-utgmp-3bet"
      ]
     },
     {
      "id": "r3-co",
      "label": "CO contro i blind",
      "entries": [
       "p-co-3bet"
      ]
     },
     {
      "id": "r3-btn",
      "label": "BTN contro il 3-bet dei blind",
      "entries": [
       "p-btn-3bet"
      ]
     },
     {
      "id": "r3-sb",
      "label": "SB contro il 3-bet del BB",
      "entries": [
       "p-sb-3bet"
      ]
     }
    ]
   },
   {
    "id": "mod3a",
    "title": "Modulo 3A · Reazioni alle 4-bet",
    "topics": [
     {
      "id": "r4-ip",
      "label": "Difesa IP contro una 4-bet",
      "entries": [
       "p-4bet-ip"
      ]
     },
     {
      "id": "r4-oop",
      "label": "Difesa OOP contro una 4-bet",
      "entries": [
       "p-4bet-oop"
      ]
     }
    ]
   },
   {
    "id": "mod4",
    "title": "Modulo 4 · Difesa del big blind",
    "topics": [
     {
      "id": "bb-rfi",
      "label": "Difesa BB contro RFI",
      "entries": [
       "p-bb-rfi"
      ]
     },
     {
      "id": "bb-depol",
      "label": "Quando 3-bettare depolarizzato",
      "entries": [
       "p-bb-depol"
      ]
     },
     {
      "id": "bb-pol-utg",
      "label": "3-bet polarizzata BB contro UTG/MP",
      "entries": [
       "p-bb-pol"
      ]
     },
     {
      "id": "bb-pol-co",
      "label": "3-bet polarizzata BB contro CO",
      "entries": [
       "p-bb-pol"
      ]
     },
     {
      "id": "bb-pol-btn",
      "label": "3-bet polarizzata BB contro BTN",
      "entries": [
       "p-bb-pol"
      ]
     },
     {
      "id": "bb-pol-sb",
      "label": "3-bet polarizzata BB contro SB",
      "entries": [
       "p-bb-pol"
      ]
     },
     {
      "id": "squeeze",
      "label": "Squeeze BB contro BTN + SB",
      "entries": [
       "p-squeeze"
      ]
     }
    ]
   }
  ]
 },
 {
  "id": "m3",
  "title": "Macroarea 3 · Postflop",
  "color": "#7B6BB5",
  "modules": [
   {
    "id": "mod5",
    "title": "Modulo 5 · Accenni postflop",
    "topics": [
     {
      "id": "cb-btn-bb",
      "label": "C-bet IP: BTN contro BB",
      "entries": [
       "post-cb-ip"
      ]
     },
     {
      "id": "cb-3bet-oop",
      "label": "C-bet in piatto 3-bet OOP: SB contro BTN",
      "entries": [
       "post-cb-3bet-oop"
      ]
     },
     {
      "id": "cb-reg",
      "label": "C-bet contro un regular",
      "entries": [
       "post-cb-reg"
      ]
     },
     {
      "id": "cb-fish",
      "label": "C-bet contro un fish",
      "entries": [
       "post-cb-fish"
      ]
     },
     {
      "id": "threeway",
      "label": "Gioco in 3-way",
      "entries": [
       "post-3way"
      ]
     },
     {
      "id": "raise-turn",
      "label": "Raise al turn",
      "entries": [
       "post-raise-turn"
      ]
     },
     {
      "id": "sizing-post",
      "label": "Sizing postflop",
      "entries": [
       "post-sizing"
      ]
     }
    ]
   },
   {
    "id": "size",
    "title": "Albero di size",
    "topics": [
     {
      "id": "sz-ip-bb",
      "label": "IP contro BB: piatto con un solo rilancio",
      "entries": [
       "s-ip-bb"
      ]
     },
     {
      "id": "sz-3bet-ip",
      "label": "Piatto 3-bet IP contro EP/CO",
      "entries": [
       "s-3bet-ip"
      ]
     },
     {
      "id": "sz-3bet-sb",
      "label": "Piatto 3-bet SB contro BTN (OOP)",
      "entries": [
       "s-3bet-sb"
      ]
     },
     {
      "id": "sz-3bet-bb",
      "label": "Piatto 3-bet BB contro SB",
      "entries": [
       "s-3bet-bb"
      ]
     },
     {
      "id": "sz-bb-donk",
      "label": "BB donk bet",
      "entries": [
       "s-bb-donk"
      ]
     }
    ]
   }
  ]
 },
 {
  "id": "m4",
  "title": "Macroarea 4 · Analisi del tavolo",
  "color": "#B5534F",
  "modules": [
   {
    "id": "hud",
    "title": "Modulo HUD",
    "topics": [
     {
      "id": "hud-gen",
      "label": "Statistiche generali: VPIP, PFR, 3-bet, squeeze",
      "entries": [
       "hud-gen"
      ]
     },
     {
      "id": "hud-wtsd",
      "label": "WTSD e W$SD",
      "entries": [
       "hud-wtsd"
      ]
     },
     {
      "id": "hud-cbet",
      "label": "Statistiche c-bet",
      "entries": [
       "hud-cbet"
      ]
     },
     {
      "id": "hud-foldcb",
      "label": "Fold contro c-bet",
      "entries": [
       "hud-foldcb"
      ]
     },
     {
      "id": "hud-missed",
      "label": "Bet contro un c-bet mancato",
      "entries": [
       "hud-missed"
      ]
     },
     {
      "id": "hud-raisecb",
      "label": "Raise contro c-bet",
      "entries": [
       "hud-raisecb"
      ]
     },
     {
      "id": "hud-donk",
      "label": "Donk bet e limp",
      "entries": [
       "hud-donk"
      ]
     },
     {
      "id": "hud-reg",
      "label": "HUD contro regular",
      "entries": [
       "hud-reg"
      ]
     },
     {
      "id": "hud-occ",
      "label": "HUD contro occasionali",
      "entries": [
       "hud-occ"
      ]
     },
     {
      "id": "hud-popup-rfi",
      "label": "Popup RFI",
      "entries": [
       "hud-popup-rfi"
      ]
     },
     {
      "id": "hud-popup-3b",
      "label": "Popup 3-bet",
      "entries": [
       "hud-popup-3b"
      ]
     },
     {
      "id": "hud-notes",
      "label": "Sistema di note, sigle, timing e size tell",
      "entries": [
       "hud-notes"
      ]
     }
    ]
   },
   {
    "id": "ts",
    "title": "Modulo Table Score",
    "topics": [
     {
      "id": "ts-regforte",
      "label": "Regular forte",
      "entries": [
       "ts-regforte"
      ]
     },
     {
      "id": "ts-regmedio",
      "label": "Regular medio",
      "entries": [
       "ts-regmedio"
      ]
     },
     {
      "id": "ts-regleak",
      "label": "Regular con leak",
      "entries": [
       "ts-regleak"
      ]
     },
     {
      "id": "ts-roccia",
      "label": "Roccia",
      "entries": [
       "ts-roccia"
      ]
     },
     {
      "id": "ts-bot",
      "label": "Ibrido / bot",
      "entries": [
       "ts-bot"
      ]
     },
     {
      "id": "ts-fish",
      "label": "Fish",
      "entries": [
       "ts-fish"
      ]
     },
     {
      "id": "ts-balena",
      "label": "Balena",
      "entries": [
       "ts-balena"
      ]
     }
    ]
   }
  ]
 }
];
