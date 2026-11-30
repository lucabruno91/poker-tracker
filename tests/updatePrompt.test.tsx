// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";

// Il modulo virtuale del service worker esiste solo nella build: qui è sostituito
// da un hook con lo stesso contratto, pilotato dal test.
const pwa = vi.hoisted(() => ({ initial: false, update: vi.fn(async () => {}) }));
vi.mock("virtual:pwa-register/react", () => ({
  useRegisterSW: () => ({
    needRefresh: useState(pwa.initial),
    offlineReady: useState(false),
    updateServiceWorker: pwa.update,
  }),
}));

import { UpdatePrompt } from "../src/ui/UpdatePrompt";

beforeEach(() => pwa.update.mockClear());
afterEach(cleanup);

describe("UpdatePrompt", () => {
  it("non mostra nulla se non c'è una versione nuova", () => {
    pwa.initial = false;
    const { container } = render(<UpdatePrompt />);
    expect(container.innerHTML).toBe("");
  });

  it("«Ricarica» attiva il nuovo service worker e ricarica", () => {
    pwa.initial = true;
    render(<UpdatePrompt />);
    expect(screen.getByRole("status").textContent).toContain("Nuova versione disponibile");
    fireEvent.click(screen.getByText("Ricarica"));
    expect(pwa.update).toHaveBeenCalledWith(true);
  });

  it("«Più tardi» chiude l'avviso senza ricaricare", () => {
    pwa.initial = true;
    render(<UpdatePrompt />);
    fireEvent.click(screen.getByText("Più tardi"));
    expect(screen.queryByRole("status")).toBeNull();
    expect(pwa.update).not.toHaveBeenCalled();
  });
});
