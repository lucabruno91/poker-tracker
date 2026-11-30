import { theoryLinks } from "../theory/statLinks";

/** «Approfondisci: <titolo> · <titolo>», con i link alle voci di teoria (`#/teoria/<id>`). */
export function TheoryLinks({ ids, prefix = "Approfondisci" }: { ids: string[]; prefix?: string }) {
  const links = theoryLinks(ids);
  if (links.length === 0) return null;
  return (
    <span className="theory-links">
      {prefix}:{" "}
      {links.map((l, i) => (
        <span key={l.id}>
          {i > 0 && " · "}
          <a href={l.href}>{l.title}</a>
        </span>
      ))}
    </span>
  );
}
