import { useMemo } from "react";
import { PreflopView } from "../../preflop/PreflopView";
import { parsePreflopQuery, preflopQuery } from "../../preflop/url";
import { replaceQuery } from "../router";

/**
 * Tabelle preflop a 100bb (SPEC §13): non dipendono dalle mani importate.
 * Modalità, scenario e mano stanno nell'indirizzo, così la schermata Mano può
 * aprire la griglia giusta.
 */
export function PreflopScreen({ query = "" }: { query?: string }) {
  const value = useMemo(() => parsePreflopQuery(query), [query]);
  return (
    <>
      <h1>Preflop a 100bb</h1>
      <PreflopView value={value} onChange={(s) => replaceQuery("#/preflop", preflopQuery(s))} />
    </>
  );
}
