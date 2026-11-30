import { spotEquity, type EquitySpot } from "./allInEv";

/** Uno spot da calcolare, con un identificativo scelto da chi lo chiede. */
export interface EquityJob extends EquitySpot {
  id: string;
}

export interface EquityMessage {
  id: string;
  equity: number;
}

/** Contesto minimo del worker (evita di mescolare i tipi "webworker" con quelli DOM). */
const ctx = self as unknown as {
  onmessage: ((event: MessageEvent<EquityJob[]>) => void) | null;
  postMessage(message: EquityMessage): void;
};

/**
 * Calcola le equity fuori dal thread dell'interfaccia: serve soprattutto agli
 * spot preflop (1,7 milioni di board). Lo usano l'all-in EV e il replayer.
 */
ctx.onmessage = (event) => {
  for (const job of event.data) {
    ctx.postMessage({ id: job.id, equity: spotEquity(job) });
  }
};
