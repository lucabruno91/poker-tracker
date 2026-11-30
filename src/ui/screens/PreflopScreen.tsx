import { PreflopView } from "../../preflop/PreflopView";

/** Tabelle preflop a 100bb (SPEC §13): non dipendono dalle mani importate. */
export function PreflopScreen() {
  return (
    <>
      <h1>Preflop a 100bb</h1>
      <PreflopView />
    </>
  );
}
