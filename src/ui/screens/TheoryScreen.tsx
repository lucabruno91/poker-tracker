import { useLiveQuery } from "dexie-react-hooks";
import { useMemo } from "react";
import { saveStudyStatus, studyStatusMap } from "../../db/study";
import { TheoryView } from "../../theory/TheoryView";
import { db } from "../data";

/** Voci di teoria del corso (SPEC §15); `id` apre una voce (indirizzo `#/teoria/<id>`). */
export function TheoryScreen({ id }: { id: string | null }) {
  const rows = useLiveQuery(() => db.study.toArray(), []);
  const status = useMemo(() => studyStatusMap(rows ?? []), [rows]);
  return (
    <>
      <h1>Teoria</h1>
      <TheoryView status={status} onSetStatus={(patch) => void saveStudyStatus(db, patch)} openId={id} />
    </>
  );
}
