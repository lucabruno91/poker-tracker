import { useLiveQuery } from "dexie-react-hooks";
import { useEffect } from "react";
import { THEME_KEY } from "../db/schema";
import { db } from "./data";

export type ThemePref = "auto" | "dark" | "light";

export const THEME_OPTIONS: { value: ThemePref; text: string }[] = [
  { value: "auto", text: "automatico (sistema)" },
  { value: "dark", text: "scuro" },
  { value: "light", text: "chiaro" },
];

/**
 * Copia sincrona della preferenza in localStorage: la legge lo script in
 * `index.html` prima del primo disegno, per evitare il lampo del tema sbagliato.
 * La fonte di verità resta `settings` (chiave `theme`).
 */
export const THEME_STORAGE_KEY = "poker-tracker-theme";

const LIGHT_QUERY = "(prefers-color-scheme: light)";

export function parseTheme(value: unknown): ThemePref {
  return value === "dark" || value === "light" ? value : "auto";
}

export function resolveTheme(pref: ThemePref, systemLight: boolean): "dark" | "light" {
  return pref === "auto" ? (systemLight ? "light" : "dark") : pref;
}

function systemLight(): boolean {
  return typeof matchMedia === "function" && matchMedia(LIGHT_QUERY).matches;
}

/** Applica il tema a `<html data-theme>` e aggiorna la copia in localStorage. */
export function applyTheme(pref: ThemePref): void {
  document.documentElement.dataset.theme = resolveTheme(pref, systemLight());
  try {
    localStorage.setItem(THEME_STORAGE_KEY, pref);
  } catch {
    // localStorage non disponibile (navigazione privata, blocchi): resta il valore del database.
  }
}

/** Preferenza salvata; `undefined` finché il database non ha risposto. */
export function useThemePref(): ThemePref | undefined {
  const saved = useLiveQuery(async () => (await db.settings.get(THEME_KEY))?.value ?? null, []);
  return saved === undefined ? undefined : parseTheme(saved);
}

/** Tiene il tema allineato al database (anche dopo ripristino o eliminazione dei dati) e, in automatico, al sistema. */
export function useThemeSync(): void {
  const pref = useThemePref();
  useEffect(() => {
    if (pref === undefined) return;
    applyTheme(pref);
    if (pref !== "auto" || typeof matchMedia !== "function") return;
    const mq = matchMedia(LIGHT_QUERY);
    const onChange = () => applyTheme("auto");
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [pref]);
}
