/**
 * Dati del modulo preflop (SPEC §13), copiati dall'app di studio
 * `poker_cash_coach.jsx` senza modificare i valori. Le funzioni che li usano
 * sono in charts.ts.
 */

/** Mano della griglia 13×13: "AKs", "QJo", "77". */
export type Hand = string;
/** Mani separate da spazi. */
export type Range = string;
/** % di rilancio, oppure rilancio (r) e seconda azione (l: limp o call); il resto è fold (o check). */
export type Mix = number | { r: number; l: number };
/** Frequenze miste per scenario. */
export type MixTable = Record<string, Record<Hand, Mix>>;
/** Modalità della vista preflop. */
export type Mode = "apertura" | "facing" | "react3" | "react4" | "squeeze";

// Aperture a 100bb: le mani pure di ogni posizione. Le tabelle vengono da un solver
// (fonti in CASH_DEEP_SOURCE); le mani miste sono in CASH_DEEP_MIX.
export const CASH_DEEP: Record<string, { raise: Range; border: Range; limp?: Range }> = {
  UTG: { raise: "AA AKs AQs AJs ATs A9s A8s A7s A6s A5s A4s A3s A2s AKo KK KQs KJs KTs K9s K8s K7s K5s AQo KQo QQ QJs QTs AJo KJo JJ JTs ATo TT 99 88", border: "" },
  HJ: { raise: "AA AKs AQs AJs ATs A9s A8s A7s A6s A5s A4s A3s A2s AKo KK KQs KJs KTs K9s K8s K7s K6s K5s K4s AQo KQo QQ QJs QTs Q9s AJo KJo QJo JJ JTs ATo KTo TT 99 88 77 66", border: "" },
  CO: { raise: "AA AKs AQs AJs ATs A9s A8s A7s A6s A5s A4s A3s A2s AKo KK KQs KJs KTs K9s K8s K7s K6s K5s K4s K3s AQo KQo QQ QJs QTs Q9s Q8s AJo KJo QJo JJ JTs J9s J8s ATo KTo QTo JTo TT T9s A9o 99 A8o 88 77 66 A5o 55", border: "" },
  BTN: { raise: "AA AKs AQs AJs ATs A9s A8s A7s A6s A5s A4s A3s A2s AKo KK KQs KJs KTs K9s K8s K7s K6s K5s K4s K3s K2s AQo KQo QQ QJs QTs Q9s Q8s Q7s Q6s Q5s Q4s AJo KJo QJo JJ JTs J9s J8s J7s J6s J5s ATo KTo QTo JTo TT T9s T8s T7s T6s A9o K9o Q9o J9o T9o 99 98s 97s A8o K8o 88 87s A7o 77 76s A6o 66 65s A5o 55 A4o 44 A3o 33", border: "" },
  SB: { raise: "AA AKs AQs AJs ATs KK KQs KJs K4s K3s K2s QQ Q7s Q6s Q5s Q4s Q3s J7s T7s A9o 97s 96s A8o 86s A7o A5o", border: "", limp: "T5s" },
};

// Frequenze di rilancio (in %) delle mani miste, per le posizioni la cui tabella viene da un solver.
export const CASH_DEEP_MIX: MixTable = {
  // per il SB ogni mano mista ha frequenza di rilancio (r) e di limp (l); il resto è fold
  SB: { A9s: { r: 71, l: 29 }, A8s: { r: 50, l: 50 }, A7s: { r: 33, l: 67 }, A6s: { r: 39, l: 61 }, A5s: { r: 57, l: 43 }, A4s: { r: 32, l: 68 }, A3s: { r: 37, l: 63 }, A2s: { r: 66, l: 34 }, AKo: { r: 95, l: 5 }, KTs: { r: 64, l: 36 }, K9s: { r: 29, l: 71 }, K8s: { r: 34, l: 66 }, K7s: { r: 66, l: 34 }, K6s: { r: 90, l: 10 }, K5s: { r: 91, l: 9 }, AQo: { r: 93, l: 7 }, KQo: { r: 76, l: 24 }, QJs: { r: 67, l: 33 }, QTs: { r: 37, l: 63 }, Q9s: { r: 27, l: 73 }, Q8s: { r: 76, l: 24 }, Q2s: { r: 75, l: 25 }, AJo: { r: 84, l: 16 }, KJo: { r: 63, l: 37 }, QJo: { r: 75, l: 25 }, JJ: { r: 90, l: 10 }, JTs: { r: 46, l: 54 }, J9s: { r: 20, l: 80 }, J8s: { r: 86, l: 14 }, J6s: { r: 59, l: 41 }, J5s: { r: 52, l: 48 }, J4s: { r: 71, l: 29 }, J3s: { r: 24, l: 41 }, ATo: { r: 74, l: 26 }, KTo: { r: 83, l: 17 }, QTo: { r: 92, l: 8 }, JTo: { r: 91, l: 9 }, TT: { r: 93, l: 7 }, T9s: { r: 42, l: 58 }, T8s: { r: 59, l: 41 }, T6s: { r: 63, l: 37 }, T4s: { r: 0, l: 8 }, K9o: { r: 97, l: 3 }, Q9o: { r: 72, l: 28 }, J9o: { r: 69, l: 31 }, T9o: { r: 79, l: 21 }, "99": { r: 59, l: 41 }, "98s": { r: 69, l: 31 }, "95s": { r: 3, l: 74 }, K8o: { r: 58, l: 42 }, Q8o: { r: 0, l: 54 }, J8o: { r: 0, l: 24 }, T8o: { r: 29, l: 42 }, "98o": { r: 63, l: 37 }, "88": { r: 49, l: 51 }, "87s": { r: 80, l: 20 }, "85s": { r: 79, l: 21 }, K7o: { r: 37, l: 63 }, "97o": { r: 0, l: 3 }, "87o": { r: 0, l: 16 }, "77": { r: 41, l: 59 }, "76s": { r: 78, l: 22 }, "75s": { r: 91, l: 9 }, "74s": { r: 0, l: 78 }, A6o: { r: 91, l: 9 }, K6o: { r: 0, l: 20 }, "76o": { r: 0, l: 3 }, "66": { r: 51, l: 49 }, "65s": { r: 81, l: 19 }, "64s": { r: 54, l: 46 }, "55": { r: 50, l: 50 }, "54s": { r: 86, l: 14 }, "53s": { r: 49, l: 51 }, A4o: { r: 90, l: 10 }, "44": { r: 66, l: 34 }, A3o: { r: 81, l: 19 }, "33": { r: 83, l: 17 }, A2o: { r: 47, l: 53 }, "22": { r: 93, l: 7 } },
  BTN: { "86s": 90, Q3s: 86, "54s": 67, "22": 32, T8o: 21, K7o: 20, A2o: 5, "75s": 4 },
  CO: { "98s": 78, A7o: 78, "44": 55, K9o: 50, T8s: 48, K2s: 46, J7s: 39, Q6s: 36, "65s": 25, "54s": 22, "33": 14, "76s": 11, A6o: 7, A4o: 5 },
  UTG: { Q9s: 85, "77": 76, K6s: 73, KTo: 60, "66": 27, "65s": 24, A5o: 21, QJo: 20, "55": 19, "54s": 19, T9s: 12, A9o: 9, "76s": 7, "44": 3 },
  HJ: { A9o: 86, Q8s: 68, A5o: 59, J9s: 48, "55": 48, T9s: 43, QTo: 36, A8o: 28, "65s": 22, "54s": 21, K3s: 15, "76s": 12, "44": 7, "33": 3 },
};
// BB contro il limp del SB (solver): le mani pure rilanciano sempre, le miste rilanciano con la frequenza indicata, tutto il resto fa check.
export const CASH_BB_VS_LIMP: { raise: Range; mix: Record<Hand, number>; source: string } = {
  raise: "AA AKs AQs AJs ATs A9s AKo KK KQs KJs KTs AQo QQ QJs Q5s AJo JJ TT A9o 99 97s 88 87s 86s 77 74s 66 55 43s",
  mix: { A7s: 12, A6s: 46, A5s: 74, A4s: 59, A3s: 28, A2s: 25, K7s: 8, K6s: 29, K5s: 57, K4s: 46, K3s: 86, K2s: 88, KQo: 97, QTs: 59, Q7s: 63, Q6s: 61, Q4s: 32, Q2s: 75, KJo: 53, QJo: 57, JTs: 95, J8s: 16, J6s: 5, J5s: 47, J4s: 46, J3s: 46, J2s: 37, ATo: 91, KTo: 37, QTo: 56, JTo: 41, T9s: 37, T8s: 3, T7s: 97, T6s: 32, T5s: 95, T4s: 95, T3s: 66, T2s: 47, K9o: 36, Q9o: 58, J9o: 60, T9o: 61, "98s": 67, "96s": 64, "95s": 97, "93s": 93, "92s": 71, A8o: 36, K8o: 10, Q8o: 53, J8o: 60, T8o: 80, "98o": 71, "85s": 47, "84s": 80, "82s": 12, A7o: 45, K7o: 71, Q7o: 51, J7o: 52, T7o: 47, "97o": 41, "87o": 43, "76s": 22, "75s": 5, A6o: 28, K6o: 63, Q6o: 44, J6o: 21, T6o: 47, "96o": 36, "86o": 16, "76o": 46, "65s": 78, "64s": 71, "63s": 12, A5o: 31, K5o: 46, Q5o: 19, J5o: 12, "85o": 14, "75o": 41, "65o": 44, "54s": 63, "53s": 72, "52s": 15, A4o: 79, K4o: 10, Q4o: 15, J4o: 33, T4o: 25, "64o": 36, "54o": 48, "44": 86, "42s": 37, A3o: 41, K3o: 14, Q3o: 27, J3o: 7, T3o: 15, "53o": 34, "43o": 8, "33": 50, "32s": 51, A2o: 47, K2o: 41, Q2o: 3, J2o: 24, T2o: 15, "42o": 10, "22": 56 },
  source: "Output di un solver: BB dopo il limp del SB, 6-max NL25, 100bb, rilancio a 3,5 bb. Le mani miste rilanciano con la frequenza indicata e fanno check il resto delle volte; non si folda mai, perché il check è gratis.",
};
// Mani miste nelle tabelle «contro un rilancio» che vengono da un solver: r = 3-bet %, l = call %, il resto è fold.
export const CASH_FACING_MIX: MixTable = {
  BB_BTN: { KQs: { r: 87, l: 13 }, KJs: { r: 2, l: 98 }, K4s: { r: 10, l: 90 }, K3s: { r: 70, l: 30 }, AQo: { r: 77, l: 23 }, Q8s: { r: 31, l: 69 }, Q7s: { r: 29, l: 71 }, Q6s: { r: 46, l: 54 }, Q5s: { r: 74, l: 26 }, Q4s: { r: 12, l: 88 }, Q3s: { r: 37, l: 63 }, KJo: { r: 70, l: 30 }, QJo: { r: 49, l: 51 }, J7s: { r: 35, l: 65 }, J6s: { r: 31, l: 69 }, J5s: { r: 60, l: 40 }, J4s: { r: 0, l: 26 }, ATo: { r: 10, l: 90 }, KTo: { r: 59, l: 41 }, QTo: { r: 53, l: 47 }, JTo: { r: 35, l: 65 }, T7s: { r: 2, l: 98 }, T6s: { r: 55, l: 45 }, K9o: { r: 24, l: 76 }, Q9o: { r: 0, l: 34 }, J9o: { r: 13, l: 18 }, T9o: { r: 29, l: 40 }, "99": { r: 16, l: 84 }, A8o: { r: 16, l: 84 }, K8o: { r: 18, l: 0 }, A7o: { r: 43, l: 57 }, "77": { r: 6, l: 94 }, "74s": { r: 0, l: 75 }, A6o: { r: 22, l: 0 }, "66": { r: 12, l: 88 }, A5o: { r: 75, l: 25 }, "55": { r: 37, l: 63 }, "52s": { r: 0, l: 21 }, A4o: { r: 67, l: 5 }, "44": { r: 6, l: 94 }, A3o: { r: 8, l: 0 }, A2o: { r: 48, l: 0 } },
  BB_CO: { AQs: { r: 23, l: 77 }, A5s: { r: 22, l: 78 }, A4s: { r: 2, l: 98 }, A2s: { r: 18, l: 82 }, K6s: { r: 35, l: 65 }, K5s: { r: 16, l: 84 }, K4s: { r: 37, l: 63 }, KQo: { r: 37, l: 63 }, Q8s: { r: 24, l: 76 }, Q7s: { r: 32, l: 48 }, Q5s: { r: 2, l: 0 }, Q4s: { r: 25, l: 7 }, Q3s: { r: 10, l: 0 }, Q2s: { r: 40, l: 0 }, AJo: { r: 13, l: 87 }, KJo: { r: 52, l: 48 }, QJo: { r: 72, l: 28 }, J7s: { r: 44, l: 2 }, KTo: { r: 7, l: 93 }, QTo: { r: 4, l: 63 }, JTo: { r: 25, l: 55 }, TT: { r: 4, l: 96 }, T7s: { r: 0, l: 85 }, A9o: { r: 18, l: 82 }, A8o: { r: 10, l: 0 }, "85s": { r: 0, l: 46 }, A7o: { r: 14, l: 0 }, A6o: { r: 12, l: 0 }, "66": { r: 29, l: 71 }, A5o: { r: 61, l: 0 }, "55": { r: 14, l: 86 }, A4o: { r: 38, l: 0 }, "44": { r: 27, l: 73 }, A3o: { r: 33, l: 0 }, "33": { r: 7, l: 93 }, A2o: { r: 4, l: 0 } },
  BB_HJ: { AQs: { r: 2, l: 98 }, A7s: { r: 7, l: 93 }, A6s: { r: 30, l: 70 }, A4s: { r: 25, l: 75 }, A3s: { r: 54, l: 46 }, A2s: { r: 89, l: 11 }, K7s: { r: 20, l: 80 }, K6s: { r: 63, l: 37 }, K5s: { r: 49, l: 51 }, K4s: { r: 72, l: 28 }, K3s: { r: 68, l: 0 }, K2s: { r: 63, l: 0 }, AQo: { r: 9, l: 91 }, KQo: { r: 45, l: 55 }, Q9s: { r: 59, l: 41 }, Q8s: { r: 90, l: 10 }, Q7s: { r: 63, l: 0 }, Q6s: { r: 41, l: 0 }, Q5s: { r: 6, l: 0 }, Q4s: { r: 2, l: 0 }, KJo: { r: 5, l: 95 }, QJo: { r: 40, l: 54 }, JJ: { r: 8, l: 92 }, J8s: { r: 0, l: 57 }, ATo: { r: 18, l: 82 }, KTo: { r: 5, l: 11 }, QTo: { r: 4, l: 0 }, JTo: { r: 0, l: 2 }, T7s: { r: 0, l: 65 }, "96s": { r: 0, l: 31 }, "88": { r: 2, l: 98 }, A7o: { r: 2, l: 0 }, "77": { r: 8, l: 92 }, "75s": { r: 6, l: 94 }, "66": { r: 8, l: 92 }, A5o: { r: 57, l: 0 }, "55": { r: 28, l: 72 }, A4o: { r: 6, l: 0 }, "43s": { r: 0, l: 96 } },
  BB_UTG: { A7s: { r: 21, l: 79 }, A6s: { r: 63, l: 37 }, A5s: { r: 7, l: 93 }, A4s: { r: 66, l: 34 }, A3s: { r: 54, l: 46 }, A2s: { r: 70, l: 30 }, AKo: { r: 75, l: 25 }, K9s: { r: 18, l: 82 }, K8s: { r: 36, l: 64 }, K7s: { r: 49, l: 51 }, K6s: { r: 80, l: 18 }, K5s: { r: 71, l: 0 }, K4s: { r: 20, l: 0 }, K3s: { r: 6, l: 0 }, K2s: { r: 40, l: 0 }, KQo: { r: 24, l: 76 }, QQ: { r: 23, l: 77 }, QJs: { r: 19, l: 81 }, Q9s: { r: 48, l: 52 }, Q8s: { r: 17, l: 0 }, AJo: { r: 4, l: 96 }, KJo: { r: 5, l: 52 }, QJo: { r: 0, l: 13 }, J8s: { r: 0, l: 2 }, ATo: { r: 25, l: 59 }, T7s: { r: 0, l: 8 }, "87s": { r: 20, l: 80 }, "77": { r: 6, l: 94 }, "76s": { r: 18, l: 82 }, "75s": { r: 8, l: 92 }, "66": { r: 11, l: 89 }, A5o: { r: 11, l: 0 }, "55": { r: 4, l: 96 }, "54s": { r: 2, l: 98 }, "53s": { r: 17, l: 83 }, "43s": { r: 27, l: 67 } },
  SB_BTN: { AJs: { r: 96, l: 4 }, ATs: { r: 16, l: 84 }, A9s: { r: 24, l: 76 }, A8s: { r: 80, l: 20 }, A6s: { r: 67, l: 0 }, A5s: { r: 86, l: 14 }, A4s: { r: 93, l: 7 }, KJs: { r: 63, l: 37 }, KTs: { r: 71, l: 29 }, K9s: { r: 89, l: 11 }, K8s: { r: 72, l: 0 }, K7s: { r: 18, l: 0 }, K6s: { r: 2, l: 0 }, K5s: { r: 22, l: 0 }, AQo: { r: 86, l: 14 }, KQo: { r: 90, l: 10 }, QJs: { r: 71, l: 29 }, QTs: { r: 83, l: 17 }, Q9s: { r: 15, l: 0 }, AJo: { r: 88, l: 12 }, QJo: { r: 45, l: 0 }, JTs: { r: 80, l: 20 }, KTo: { r: 36, l: 0 }, TT: { r: 96, l: 4 }, T9s: { r: 10, l: 0 }, "99": { r: 47, l: 53 }, "88": { r: 57, l: 43 }, "77": { r: 42, l: 48 }, "66": { r: 35, l: 19 }, "65s": { r: 4, l: 0 }, "55": { r: 7, l: 22 } },
  SB_CO: { AQs: { r: 80, l: 20 }, AJs: { r: 53, l: 47 }, A9s: { r: 27, l: 25 }, A7s: { r: 24, l: 0 }, A6s: { r: 65, l: 0 }, A5s: { r: 75, l: 25 }, A2s: { r: 98, l: 0 }, KQs: { r: 72, l: 28 }, KJs: { r: 36, l: 64 }, KTs: { r: 71, l: 29 }, K9s: { r: 39, l: 0 }, K8s: { r: 2, l: 0 }, K7s: { r: 36, l: 0 }, K6s: { r: 80, l: 0 }, K4s: { r: 4, l: 0 }, K3s: { r: 7, l: 0 }, AQo: { r: 84, l: 16 }, QJs: { r: 75, l: 25 }, QTs: { r: 81, l: 12 }, AJo: { r: 96, l: 4 }, KJo: { r: 60, l: 0 }, JTs: { r: 0, l: 18 }, ATo: { r: 10, l: 0 }, KTo: { r: 24, l: 0 }, TT: { r: 63, l: 37 }, "99": { r: 17, l: 66 }, "88": { r: 4, l: 43 }, "77": { r: 11, l: 33 }, "66": { r: 23, l: 16 }, "65s": { r: 0, l: 2 }, "55": { r: 0, l: 12 }, "54s": { r: 0, l: 2 }, "44": { r: 0, l: 4 } },
  SB_HJ: { AQs: { r: 49, l: 51 }, ATs: { r: 5, l: 95 }, A9s: { r: 17, l: 14 }, A8s: { r: 17, l: 0 }, A7s: { r: 48, l: 0 }, A6s: { r: 12, l: 0 }, A5s: { r: 70, l: 30 }, A2s: { r: 77, l: 0 }, KQs: { r: 4, l: 96 }, KJs: { r: 51, l: 49 }, KTs: { r: 76, l: 24 }, K9s: { r: 25, l: 0 }, K8s: { r: 19, l: 0 }, K7s: { r: 68, l: 0 }, K6s: { r: 48, l: 0 }, K5s: { r: 2, l: 0 }, K4s: { r: 13, l: 0 }, AQo: { r: 73, l: 27 }, QJs: { r: 55, l: 18 }, AJo: { r: 35, l: 0 }, KJo: { r: 27, l: 0 }, JJ: { r: 64, l: 36 }, JTs: { r: 0, l: 24 }, TT: { r: 14, l: 86 }, "99": { r: 18, l: 67 }, "88": { r: 14, l: 47 }, "77": { r: 20, l: 39 }, "66": { r: 13, l: 16 }, "65s": { r: 0, l: 13 }, "55": { r: 4, l: 17 }, "54s": { r: 0, l: 8 }, "44": { r: 0, l: 2 } },
  BTN_CO: { AQs: { r: 90, l: 10 }, AJs: { r: 26, l: 74 }, ATs: { r: 17, l: 83 }, A9s: { r: 71, l: 29 }, A8s: { r: 63, l: 14 }, A7s: { r: 78, l: 0 }, A5s: { r: 81, l: 19 }, KQs: { r: 49, l: 51 }, KJs: { r: 53, l: 47 }, KTs: { r: 46, l: 54 }, K9s: { r: 56, l: 0 }, K7s: { r: 16, l: 0 }, K6s: { r: 44, l: 0 }, K5s: { r: 40, l: 0 }, K4s: { r: 8, l: 0 }, AQo: { r: 76, l: 24 }, QJs: { r: 67, l: 33 }, QTs: { r: 78, l: 22 }, QJo: { r: 5, l: 0 }, JJ: { r: 97, l: 3 }, JTs: { r: 21, l: 31 }, ATo: { r: 9, l: 0 }, KTo: { r: 14, l: 0 }, TT: { r: 56, l: 44 }, "99": { r: 25, l: 61 }, "88": { r: 12, l: 47 }, "77": { r: 15, l: 32 }, "76s": { r: 7, l: 0 }, "66": { r: 27, l: 19 }, "65s": { r: 10, l: 7 }, "55": { r: 0, l: 5 }, "54s": { r: 10, l: 12 }, "44": { r: 0, l: 3 } },
  BTN_HJ: { AQs: { r: 63, l: 37 }, ATs: { r: 19, l: 81 }, A9s: { r: 51, l: 29 }, A8s: { r: 72, l: 5 }, A7s: { r: 95, l: 0 }, A6s: { r: 37, l: 0 }, A5s: { r: 71, l: 29 }, A4s: { r: 93, l: 7 }, A2s: { r: 81, l: 0 }, KQs: { r: 16, l: 84 }, KJs: { r: 33, l: 67 }, KTs: { r: 56, l: 44 }, K9s: { r: 25, l: 0 }, K8s: { r: 41, l: 0 }, K7s: { r: 75, l: 0 }, K5s: { r: 34, l: 0 }, K4s: { r: 12, l: 0 }, AQo: { r: 69, l: 31 }, QJs: { r: 78, l: 22 }, QTs: { r: 54, l: 3 }, AJo: { r: 36, l: 0 }, KJo: { r: 36, l: 0 }, JJ: { r: 50, l: 50 }, JTs: { r: 0, l: 34 }, TT: { r: 22, l: 78 }, "99": { r: 19, l: 61 }, "88": { r: 24, l: 53 }, "77": { r: 29, l: 32 }, "76s": { r: 0, l: 5 }, "66": { r: 12, l: 17 }, "65s": { r: 7, l: 19 }, "55": { r: 0, l: 9 }, "54s": { r: 10, l: 19 }, "44": { r: 0, l: 3 } },
  BTN_UTG: { AQs: { r: 55, l: 45 }, ATs: { r: 25, l: 75 }, A9s: { r: 59, l: 22 }, A8s: { r: 36, l: 0 }, A7s: { r: 51, l: 0 }, A6s: { r: 61, l: 0 }, A5s: { r: 64, l: 36 }, A2s: { r: 16, l: 0 }, KQs: { r: 17, l: 83 }, KJs: { r: 50, l: 50 }, KTs: { r: 66, l: 34 }, K9s: { r: 24, l: 0 }, K8s: { r: 14, l: 0 }, K7s: { r: 21, l: 0 }, K6s: { r: 14, l: 0 }, K5s: { r: 51, l: 0 }, AQo: { r: 71, l: 29 }, QQ: { r: 88, l: 12 }, QJs: { r: 88, l: 12 }, QTs: { r: 3, l: 5 }, JJ: { r: 21, l: 79 }, JTs: { r: 0, l: 22 }, TT: { r: 39, l: 61 }, "99": { r: 29, l: 51 }, "88": { r: 20, l: 46 }, "77": { r: 7, l: 24 }, "76s": { r: 7, l: 10 }, "66": { r: 10, l: 15 }, "65s": { r: 21, l: 24 }, "55": { r: 0, l: 10 }, "54s": { r: 14, l: 27 }, "44": { r: 0, l: 5 } },
  CO_HJ: { AQs: { r: 69, l: 31 }, AJs: { r: 14, l: 86 }, ATs: { r: 56, l: 44 }, A9s: { r: 51, l: 8 }, A8s: { r: 60, l: 0 }, A7s: { r: 81, l: 0 }, A6s: { r: 31, l: 0 }, A5s: { r: 74, l: 16 }, A4s: { r: 95, l: 5 }, A2s: { r: 51, l: 0 }, KQs: { r: 47, l: 53 }, KJs: { r: 66, l: 34 }, KTs: { r: 62, l: 26 }, K8s: { r: 22, l: 0 }, K7s: { r: 53, l: 0 }, K6s: { r: 3, l: 0 }, K5s: { r: 54, l: 0 }, K4s: { r: 10, l: 0 }, AQo: { r: 90, l: 10 }, QQ: { r: 93, l: 7 }, QJs: { r: 67, l: 11 }, KJo: { r: 22, l: 0 }, JJ: { r: 52, l: 48 }, JTs: { r: 0, l: 7 }, TT: { r: 41, l: 41 }, "99": { r: 10, l: 31 }, "88": { r: 14, l: 26 }, "77": { r: 20, l: 14 }, "76s": { r: 0, l: 3 }, "66": { r: 5, l: 8 }, "65s": { r: 12, l: 7 }, "54s": { r: 8, l: 12 } },
  CO_UTG: { AQs: { r: 59, l: 41 }, AJs: { r: 33, l: 67 }, ATs: { r: 54, l: 46 }, A9s: { r: 49, l: 5 }, A8s: { r: 22, l: 0 }, A7s: { r: 41, l: 0 }, A6s: { r: 42, l: 0 }, A5s: { r: 74, l: 18 }, A3s: { r: 88, l: 0 }, KQs: { r: 42, l: 58 }, KJs: { r: 84, l: 16 }, KTs: { r: 42, l: 17 }, K9s: { r: 46, l: 0 }, K8s: { r: 3, l: 0 }, K7s: { r: 19, l: 0 }, K6s: { r: 19, l: 0 }, K5s: { r: 52, l: 0 }, K4s: { r: 10, l: 0 }, AQo: { r: 88, l: 12 }, KQo: { r: 95, l: 0 }, QQ: { r: 83, l: 17 }, QJs: { r: 14, l: 0 }, JJ: { r: 43, l: 57 }, JTs: { r: 0, l: 10 }, TT: { r: 36, l: 37 }, "99": { r: 17, l: 27 }, "88": { r: 10, l: 26 }, "87s": { r: 3, l: 0 }, "77": { r: 5, l: 14 }, "76s": { r: 7, l: 3 }, "66": { r: 0, l: 7 }, "65s": { r: 26, l: 10 }, "54s": { r: 12, l: 14 } },
  SB_UTG: { AQs: { r: 16, l: 84 }, AJs: { r: 5, l: 95 }, ATs: { r: 47, l: 53 }, A9s: { r: 17, l: 14 }, A7s: { r: 16, l: 0 }, A6s: { r: 24, l: 0 }, A5s: { r: 81, l: 19 }, A3s: { r: 76, l: 0 }, KQs: { r: 60, l: 40 }, KJs: { r: 64, l: 36 }, KTs: { r: 84, l: 16 }, K9s: { r: 14, l: 0 }, K8s: { r: 14, l: 0 }, K7s: { r: 14, l: 0 }, K6s: { r: 42, l: 0 }, K5s: { r: 26, l: 0 }, K4s: { r: 5, l: 0 }, AQo: { r: 72, l: 28 }, KQo: { r: 37, l: 5 }, QQ: { r: 86, l: 14 }, QJs: { r: 83, l: 9 }, JJ: { r: 16, l: 84 }, JTs: { r: 0, l: 14 }, TT: { r: 39, l: 61 }, "99": { r: 20, l: 46 }, "88": { r: 19, l: 40 }, "77": { r: 15, l: 29 }, "76s": { r: 17, l: 0 }, "66": { r: 12, l: 15 }, "65s": { r: 14, l: 16 }, "55": { r: 0, l: 12 }, "54s": { r: 15, l: 12 } },
  HJ_UTG: { AQs: { r: 61, l: 39 }, AJs: { r: 52, l: 48 }, ATs: { r: 48, l: 33 }, A9s: { r: 55, l: 0 }, A8s: { r: 15, l: 0 }, A7s: { r: 47, l: 0 }, A6s: { r: 41, l: 0 }, A5s: { r: 71, l: 10 }, A3s: { r: 70, l: 0 }, A2s: { r: 4, l: 0 }, AKo: { r: 95, l: 5 }, KQs: { r: 64, l: 36 }, KJs: { r: 90, l: 10 }, KTs: { r: 59, l: 9 }, K9s: { r: 28, l: 0 }, K8s: { r: 14, l: 0 }, K7s: { r: 17, l: 0 }, K6s: { r: 26, l: 0 }, K5s: { r: 57, l: 0 }, K4s: { r: 9, l: 0 }, AQo: { r: 83, l: 5 }, KQo: { r: 81, l: 0 }, QQ: { r: 85, l: 15 }, JJ: { r: 57, l: 43 }, JTs: { r: 0, l: 5 }, TT: { r: 27, l: 25 }, "99": { r: 10, l: 19 }, "88": { r: 14, l: 17 }, "87s": { r: 7, l: 0 }, "77": { r: 7, l: 5 }, "76s": { r: 10, l: 0 }, "66": { r: 3, l: 5 }, "65s": { r: 28, l: 9 }, "55": { r: 0, l: 5 }, "54s": { r: 11, l: 14 } },
  BB_SB: { ATs: { r: 5, l: 95 }, A6s: { r: 10, l: 90 }, A4s: { r: 85, l: 15 }, A3s: { r: 20, l: 80 }, A2s: { r: 49, l: 51 }, KTs: { r: 17, l: 83 }, K6s: { r: 29, l: 71 }, K5s: { r: 14, l: 86 }, K4s: { r: 7, l: 93 }, K3s: { r: 21, l: 79 }, K2s: { r: 5, l: 95 }, KQo: { r: 17, l: 83 }, QJs: { r: 81, l: 19 }, QTs: { r: 15, l: 85 }, Q3s: { r: 64, l: 36 }, AJo: { r: 5, l: 95 }, JTs: { r: 46, l: 54 }, J9s: { r: 14, l: 86 }, J8s: { r: 11, l: 89 }, J6s: { r: 61, l: 39 }, J5s: { r: 79, l: 21 }, J4s: { r: 66, l: 7 }, J3s: { r: 37, l: 0 }, J2s: { r: 36, l: 0 }, KTo: { r: 26, l: 74 }, QTo: { r: 32, l: 68 }, JTo: { r: 21, l: 79 }, T9s: { r: 85, l: 15 }, T8s: { r: 21, l: 79 }, T7s: { r: 8, l: 92 }, T6s: { r: 44, l: 56 }, K9o: { r: 69, l: 31 }, Q9o: { r: 58, l: 0 }, J9o: { r: 31, l: 14 }, T9o: { r: 12, l: 78 }, "99": { r: 53, l: 47 }, "98s": { r: 19, l: 81 }, "97s": { r: 19, l: 81 }, K8o: { r: 67, l: 0 }, J8o: { r: 7, l: 0 }, "88": { r: 5, l: 95 }, "87s": { r: 27, l: 73 }, "86s": { r: 5, l: 95 }, A7o: { r: 79, l: 21 }, K7o: { r: 20, l: 0 }, "76s": { r: 32, l: 68 }, "74s": { r: 0, l: 80 }, "66": { r: 15, l: 85 }, "65s": { r: 53, l: 47 }, A5o: { r: 21, l: 79 }, K5o: { r: 22, l: 0 }, "54s": { r: 54, l: 46 }, A4o: { r: 91, l: 9 }, "44": { r: 14, l: 86 }, A3o: { r: 91, l: 0 }, A2o: { r: 60, l: 0 } },
};
export const CASH_FACING_SOURCE: Record<string, string> = {
  BB_BTN: "Output di un solver: BB contro il rilancio a 2,5 bb del BTN, 6-max NL25, 100bb, 3-bet a 13,5 bb. Le mani miste si giocano con le frequenze indicate.",
  BB_CO: "Output di un solver: BB contro il rilancio a 2,5 bb del CO, 6-max NL25, 100bb, 3-bet a 13,5 bb. Le mani miste si giocano con le frequenze indicate.",
  BB_HJ: "Output di un solver: BB contro il rilancio a 2,5 bb dell'HJ, 6-max NL25, 100bb, 3-bet a 13,5 bb. Le mani miste si giocano con le frequenze indicate.",
  BB_UTG: "Output di un solver: BB contro il rilancio a 2,5 bb di UTG, 6-max NL25, 100bb, 3-bet a 13,5 bb. Le mani miste si giocano con le frequenze indicate.",
  SB_BTN: "Output di un solver: SB contro il rilancio a 2,5 bb del BTN, 6-max NL25, 100bb, 3-bet a 11 bb. Le mani miste si giocano con le frequenze indicate.",
  SB_CO: "Output di un solver: SB contro il rilancio a 2,5 bb del CO, 6-max NL25, 100bb, 3-bet a 11 bb. Le mani miste si giocano con le frequenze indicate.",
  SB_HJ: "Output di un solver: SB contro il rilancio a 2,5 bb dell'HJ, 6-max NL25, 100bb, 3-bet a 11 bb. Le mani miste si giocano con le frequenze indicate.",
  BTN_CO: "Output di un solver: BTN contro il rilancio a 2,5 bb del CO, 6-max NL25, 100bb, 3-bet a 8 bb. Le mani miste si giocano con le frequenze indicate.",
  BTN_HJ: "Output di un solver: BTN contro il rilancio a 2,5 bb dell'HJ, 6-max NL25, 100bb, 3-bet a 8 bb. Le mani miste si giocano con le frequenze indicate.",
  BTN_UTG: "Output di un solver: BTN contro il rilancio a 2,5 bb di UTG, 6-max NL25, 100bb, 3-bet a 8 bb. Le mani miste si giocano con le frequenze indicate.",
  CO_HJ: "Output di un solver: CO contro il rilancio a 2,5 bb dell'HJ dopo il fold di UTG, 6-max NL25, 100bb, 3-bet a 8 bb. Le mani miste si giocano con le frequenze indicate.",
  CO_UTG: "Output di un solver: CO contro il rilancio a 2,5 bb di UTG, 6-max NL25, 100bb, 3-bet a 8 bb. Le mani miste si giocano con le frequenze indicate.",
  SB_UTG: "Output di un solver: SB contro il rilancio a 2,5 bb di UTG, 6-max NL25, 100bb, 3-bet a 11 bb. Le mani miste si giocano con le frequenze indicate.",
  HJ_UTG: "Output di un solver: HJ contro il rilancio a 2,5 bb di UTG, 6-max NL25, 100bb, 3-bet a 8 bb. Le mani miste si giocano con le frequenze indicate.",
  BB_SB: "Output di un solver: BB contro il rilancio a 3,5 bb del SB, 6-max NL25, 100bb, 3-bet a 10,5 bb. Le mani miste si giocano con le frequenze indicate.",
};
// Mani miste nelle reazioni a 3-bet che vengono da un solver: r = 4-bet %, l = call %, il resto è fold.
export const CASH_REACT3_MIX: MixTable = {
  SB_BB: { A8s: { r: 21, l: 79 }, A7s: { r: 67, l: 33 }, A5s: { r: 57, l: 43 }, A2s: { r: 58, l: 0 }, KJs: { r: 82, l: 18 }, KTs: { r: 11, l: 89 }, K8s: { r: 77, l: 0 }, K7s: { r: 32, l: 0 }, K5s: { r: 36, l: 0 }, QTs: { r: 19, l: 81 }, KJo: { r: 57, l: 0 }, QJo: { r: 26, l: 0 }, J9s: { r: 35, l: 65 }, KTo: { r: 26, l: 0 }, QTo: { r: 9, l: 0 }, JTo: { r: 9, l: 0 }, T9s: { r: 60, l: 40 }, T8s: { r: 64, l: 9 }, "99": { r: 49, l: 51 }, "88": { r: 13, l: 87 }, "87s": { r: 0, l: 12 }, "77": { r: 4, l: 96 }, "76s": { r: 0, l: 9 }, "66": { r: 9, l: 91 }, "65s": { r: 0, l: 4 }, "55": { r: 24, l: 76 }, "44": { r: 0, l: 39 }, "33": { r: 0, l: 7 } },
};
export const CASH_REACT3_SOURCE: Record<string, string> = {
  SB_BB: "Output di un solver: SB contro la 3-bet a 10,5 bb del BB, 6-max NL25, 100bb, 4-bet a 22 bb. Le mani che il SB non rilancia mai restano fuori; le altre si giocano con le frequenze indicate.",
};
export const CASH_DEEP_SOURCE: Record<string, string> = {
  SB: "Output di un solver: SB dopo il fold di tutti, 6-max NL25, 100bb, rilancio a 3,5 bb. Il solver mescola rilancio e limp (completare il big blind); le mani miste si giocano con le frequenze indicate, il resto è fold.",
  BTN: "Output di un solver: BTN dopo il fold di UTG, HJ e CO, 6-max NL25, 100bb, rilancio a 2,5 bb. Le mani miste si rilanciano con la frequenza indicata, altrimenti fold.",
  CO: "Output di un solver: CO dopo il fold di UTG e HJ, 6-max NL25, 100bb, rilancio a 2,5 bb. Le mani miste si rilanciano con la frequenza indicata, altrimenti fold.",
  UTG: "Output di un solver: apertura da UTG, 6-max NL25, 100bb, rilancio a 2,5 bb. Le mani miste si rilanciano con la frequenza indicata, altrimenti fold.",
  HJ: "Output di un solver: HJ dopo il fold di UTG, 6-max NL25, 100bb, rilancio a 2,5 bb. Le mani miste si rilanciano con la frequenza indicata, altrimenti fold.",
};

export const CASH_FACING: Record<string, { three: Range; call: Range }> = {
  HJ_UTG: { three: "AA AKs A4s KK", call: "" },
  CO_UTG: { three: "AA AKs A4s AKo KK", call: "" },
  CO_HJ: { three: "AA AKs A3s AKo KK KQo", call: "" },
  BTN_UTG: { three: "AA AKs A4s A3s AKo KK KQo", call: "AJs" },
  BTN_HJ: { three: "AA AKs A3s AKo KK KQo QQ", call: "AJs" },
  BTN_CO: { three: "AA AKs A6s A4s A3s A2s AKo KK KQo QQ AJo KJo", call: "" },
  SB_UTG: { three: "AA AKs A4s AKo KK", call: "" },
  SB_HJ: { three: "AA AKs A4s A3s AKo KK KQo QQ", call: "AJs" },
  SB_CO: { three: "AA AKs A4s A3s AKo KK KQo QQ JJ", call: "ATs" },
  SB_BTN: { three: "AA AKs AQs A7s A3s A2s AKo KK KQs QQ KJo JJ ATo", call: "" },
  BB_UTG: { three: "AA AKs KK", call: "AQs AJs ATs A9s A8s KQs KJs KTs AQo QTs JJ JTs J9s TT T9s T8s 99 98s 97s 88 86s 65s 64s 44 33 22" },
  BB_HJ: { three: "AA AKs AKo KK QQ", call: "AJs ATs A9s A8s A5s KQs KJs KTs K9s K8s QJs QTs AJo JTs J9s TT T9s T8s 99 98s 97s 87s 86s 76s 65s 64s 54s 53s 44 33 22" },
  BB_CO: { three: "AA AKs AKo KK K3s K2s QQ Q6s JJ", call: "AJs ATs A9s A8s A7s A6s A3s KQs KJs KTs K9s K8s K7s AQo QJs QTs Q9s JTs J9s J8s ATo T9s T8s 99 98s 97s 96s 88 87s 86s 77 76s 75s 65s 64s 54s 53s 43s 22" },
  BB_BTN: { three: "AA AKs AQs AKo KK K2s QQ Q2s JJ TT", call: "AJs ATs A9s A8s A7s A6s A5s A4s A3s A2s KTs K9s K8s K7s K6s K5s KQo QJs QTs Q9s AJo JTs J9s J8s T9s T8s A9o 98s 97s 96s 88 87s 86s 85s 76s 75s 65s 64s 54s 53s 43s 33 22" },
  BB_SB: { three: "AA AKs AQs AJs A5s AKo KK KQs KJs AQo QQ Q2s JJ TT A6o", call: "A9s A8s A7s K9s K8s K7s Q9s Q8s Q7s Q6s Q5s Q4s KJo QJo J7s ATo A9o 96s A8o 85s 77 75s 64s 55 53s 43s 33 22" },
};

export const CASH_REACT3: Record<string, { four: Range; call: Range }> = {
  UTG_BLINDS: { four: "AA AKs A5s AKo KK QQ", call: "AQs AJs ATs KQs KJs AQo QJs JJ JTs TT T9s 99 88 77" },
  HJ_BLINDS: { four: "AA AKs A5s AKo KK QQ", call: "AQs AJs ATs A9s KQs KJs KTs AQo QJs JJ JTs TT T9s 99 88 77 66" },
  CO_BLINDS: { four: "AA AKs A5s A4s AKo KK QQ", call: "AQs AJs ATs A9s KQs KJs KTs AQo QJs QTs JJ JTs TT T9s 99 98s 88 77 76s 66 55" },
  BTN_BLINDS: { four: "AA AKs A5s A4s A3s AKo KK QQ", call: "AQs AJs ATs A9s A8s A7s A6s A2s KQs KJs KTs K9s AQo QJs QTs AJo JJ JTs J9s ATo TT T9s T8s 99 98s 88 87s 77 76s 66 55 44 33 22" },
  SB_BB: { four: "AA AKs AQs A6s A4s A3s AKo KK AQo KQo QQ Q9s AJo JJ ATo TT", call: "AJs ATs A9s KQs K9s QJs JTs" },
  HJ_BTN: { four: "AA AKs A5s AKo KK QQ", call: "AQs AJs KQs KJs AQo QJs JJ JTs TT 99 88" },
  CO_BTN: { four: "AA AKs A5s AKo KK QQ", call: "AQs AJs ATs KQs KJs AQo QJs JJ JTs TT T9s 99 88 77 66" },
};

export const CASH_REACT4: Record<string, { shove: Range; call: Range }> = {
  IP: { shove: "AA AKs KK", call: "AKo QQ JJ" },
  OOP: { shove: "AA AKs KK", call: "AKo QQ" },
};

export const CASH_SQUEEZE: Record<string, { squeeze: Range; call: Range }> = {
  BB_BTN_SB: { squeeze: "AA AKs AQs A5s A4s A3s A2s AKo KK QQ JJ", call: "ATs A9s A8s A7s A6s KJs KTs K9s K8s K7s K6s K5s K4s K3s K2s KQo QJs QTs Q9s Q8s Q7s Q6s Q5s AJo KJo QJo JTs J9s J8s J7s ATo KTo QTo JTo T9s T8s T7s A9o K9o Q9o J9o T9o 99 98s 97s 96s A8o T8o 98o 88 87s 86s 85s A7o 77 75s 74s A6o 66 65s 64s 55 54s 53s 44 43s 33 22" },
  BB_CO_BTN: { squeeze: "AA AKs AQs A5s A4s AKo KK QQ JJ", call: "AJs ATs A9s A8s A7s A6s KQs KJs KTs K9s K8s K7s K6s K5s K4s AQo KQo QJs QTs Q9s Q8s Q7s AJo KJo QJo JTs J9s J8s J7s ATo KTo QTo JTo T9s T8s T7s A9o T9o 99 98s 97s 96s 88 87s 86s 77 76s 75s 66 65s 64s 55 54s 53s 44 33 22" },
};

export const REACT3_BASE: Record<string, string> = { UTG_BLINDS: "UTG", HJ_BLINDS: "HJ", CO_BLINDS: "CO", BTN_BLINDS: "BTN", SB_BB: "SB", HJ_BTN: "HJ", CO_BTN: "CO" };
export const REACT3_LABEL: Record<string, string> = {
  UTG_BLINDS: "UTG contro i blind",
  HJ_BLINDS: "HJ contro i blind",
  CO_BLINDS: "CO contro i blind",
  BTN_BLINDS: "BTN contro i blind",
  SB_BB: "SB contro il BB",
  HJ_BTN: "HJ contro il BTN (OOP)",
  CO_BTN: "CO contro il BTN (OOP)",
};
export const REACT4_LABEL: Record<string, string> = { IP: "In posizione", OOP: "Fuori posizione" };
export const SQUEEZE_LABEL: Record<string, string> = { BB_BTN_SB: "BB: rilancio BTN, call SB", BB_CO_BTN: "BB: rilancio CO, call BTN" };
export const FACING_OPENERS: Record<string, string[]> = {
  HJ: ["UTG"],
  CO: ["UTG", "HJ"],
  BTN: ["UTG", "HJ", "CO"],
  SB: ["UTG", "HJ", "CO", "BTN"],
  BB: ["UTG", "HJ", "CO", "BTN", "SB"],
};
export const MODES: { id: Mode; label: string }[] = [
  { id: "apertura", label: "Apertura" },
  { id: "facing", label: "Contro un rilancio" },
  { id: "react3", label: "Reazione a una 3-bet" },
  { id: "react4", label: "Reazione a una 4-bet" },
  { id: "squeeze", label: "Squeeze" },
];
export const MODE_NOTE: Record<Mode, string> = {
  apertura:
    "Tabelle di apertura da un solver (6-max NL25, 100bb), rilancio a 2,5 bb, ma 3,5 bb dal piccolo buio e 3,5 bb anche per il rilancio del BB contro il limp del SB. Le mani «miste» si giocano con la frequenza indicata; dal SB il solver usa anche il limp. Viene da un solver anche la risposta del BB al limp del SB; le difese del BB contro un rilancio sono nella modalità «Contro un rilancio».",
  facing:
    "Contro un rilancio di 2,5 bb (3,5 bb se rilancia il SB). Tutte le tabelle vengono da un solver (6-max NL25, 100bb), con mani miste: 3-bet a 8 bb in posizione, 11 bb dal SB, 13,5 bb dal BB contro UTG, HJ, CO e BTN e 10,5 bb dal BB contro il SB.",
  react3:
    "Hai aperto e subisci una 3-bet. «4-bet»: AA-QQ e AK più qualche bluff con blocker (A5s-A3s) dove il range di apertura è largo. Il valore «continui con» è la quota del tuo range di apertura con cui non folda. La tabella del SB contro il BB viene da un solver (4-bet a 22 bb, mani miste); le altre sono di riferimento.",
  react4:
    "Hai fatto 3-bet e subisci una 4-bet (circa 22-25 bb). Sono range molto stretti: contro avversari che 4-bettano poco, folda anche QQ e AKo.",
  squeeze:
    "Un giocatore rilancia, un altro chiama e tu fai squeeze dal grande buio (12-14 bb). «Call» è l'alternativa: la tabella del BB contro il rilancio, senza le mani da squeeze.",
};
