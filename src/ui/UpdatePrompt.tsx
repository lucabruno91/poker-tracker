import { useRegisterSW } from "virtual:pwa-register/react";

/** Ogni quanto l'app aperta controlla se c'è un deploy nuovo. */
const UPDATE_CHECK_MS = 60 * 60 * 1000;

/** Avviso «Nuova versione disponibile» dopo un deploy: ricarica solo su richiesta. */
export function UpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      if (registration) setInterval(() => void registration.update(), UPDATE_CHECK_MS);
    },
  });

  if (!needRefresh) return null;
  return (
    <div className="update-prompt" role="status">
      <span>Nuova versione disponibile.</span>
      <button type="button" className="primary" onClick={() => void updateServiceWorker(true)}>
        Ricarica
      </button>
      <button type="button" onClick={() => setNeedRefresh(false)}>
        Più tardi
      </button>
    </div>
  );
}
