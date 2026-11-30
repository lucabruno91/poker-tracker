// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { TheoryView } from "../src/theory/TheoryView";
import { setEntryStatus } from "../src/theory/links";
import { href, parseRoute } from "../src/ui/router";

afterEach(cleanup);

const head = (title: string) => screen.getByRole("button", { name: new RegExp(title) });

describe("TheoryView", () => {
  it("voci raggruppate per macroarea, tutte chiuse; niente «In preparazione»", () => {
    render(<TheoryView status={{}} onSetStatus={() => {}} />);
    const areas = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
    expect(areas).toHaveLength(4);
    expect(areas[0]).toMatch(/^Macroarea 1/);
    expect(screen.getAllByRole("article")).toHaveLength(61);
    expect(screen.queryAllByRole("button", { expanded: true })).toHaveLength(0);
    expect(screen.queryByText("In preparazione")).toBeNull();
  });

  it("toccando l'intestazione la voce si apre e si chiude", () => {
    render(<TheoryView status={{}} onSetStatus={() => {}} />);
    const button = head("Donk bet del BB");
    fireEvent.click(button);
    expect(button.getAttribute("aria-expanded")).toBe("true");
    expect(within(button.closest("article")!).getByRole("group", { name: /Segna/ })).toBeTruthy();
    fireEvent.click(button);
    expect(button.getAttribute("aria-expanded")).toBe("false");
  });

  it("la ricerca filtra e apre tutte le voci trovate", () => {
    render(<TheoryView status={{}} onSetStatus={() => {}} />);
    fireEvent.change(screen.getByRole("searchbox", { name: "Cerca nella teoria" }), { target: { value: "commissione" } });
    const articles = screen.getAllByRole("article");
    expect(articles).toHaveLength(1);
    expect(within(articles[0]!).getByRole("button", { expanded: true }).textContent).toMatch(/Rake/);
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "zzzz" } });
    expect(screen.getByText("Nessuna voce trovata.")).toBeTruthy();
  });

  it("«Segna come» passa lo stato per tutti gli argomenti collegati; il pallino mostra lo stato", () => {
    const onSetStatus = vi.fn();
    const { rerender } = render(<TheoryView status={{}} onSetStatus={onSetStatus} openId="p-bb-pol" />);
    const card = document.getElementById("entry-p-bb-pol")!;
    expect(within(card).getByRole("img", { name: "Stato: Da fare" })).toBeTruthy();
    fireEvent.click(within(card).getByRole("button", { name: "Chiaro" }));
    expect(onSetStatus).toHaveBeenCalledWith(setEntryStatus("p-bb-pol", "clear"));
    rerender(<TheoryView status={setEntryStatus("p-bb-pol", "clear")} onSetStatus={onSetStatus} openId="p-bb-pol" />);
    expect(within(card).getByRole("img", { name: "Stato: Chiaro" })).toBeTruthy();
    expect(within(card).getByRole("button", { name: "Chiaro" }).getAttribute("aria-pressed")).toBe("true");
  });

  it("openId apre la voce e la porta in vista", () => {
    const scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll;
    render(<TheoryView status={{}} onSetStatus={() => {}} openId="hud-donk" />);
    expect(head("Donk bet e limp").getAttribute("aria-expanded")).toBe("true");
    expect(scroll).toHaveBeenCalled();
  });
});

describe("indirizzo della schermata Teoria", () => {
  it("#/teoria e #/teoria/<id>", () => {
    expect(parseRoute(href.theory())).toEqual({ name: "theory", id: null });
    expect(href.theory("p-bb-pol")).toBe("#/teoria/p-bb-pol");
    expect(parseRoute(href.theory("p-bb-pol"))).toEqual({ name: "theory", id: "p-bb-pol" });
  });
});
