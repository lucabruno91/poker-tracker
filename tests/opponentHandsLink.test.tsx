// @vitest-environment jsdom
import "fake-indexeddb/auto";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { OpponentDetail } from "../src/ui/screens/OpponentDetail";
import { buildSessions } from "../src/stats/sessions";
import { parseHandQuery } from "../src/stats/handFilters";
import { parseRoute } from "../src/ui/router";
import type { AppData } from "../src/ui/data";
import { handsOf } from "./helpers";

afterEach(cleanup);

const hands = ["example.txt", "sidepot.txt", "headsup.txt", "limp.txt"].flatMap(handsOf);
const data: AppData = {
  loading: false,
  hands,
  handsById: new Map(hands.map((h) => [h.id, h])),
  sessions: buildSessions(hands, "HeroPlayer"),
  profiles: new Map(),
  hero: "HeroPlayer",
};

describe("link alle mani giocate contro un avversario", () => {
  it("dal riquadro «Contro di te» alla lista Mani filtrata", () => {
    render(<OpponentDetail data={data} name="Ab9//123" />);
    const link = screen.getByRole("link", { name: "Vedi la mano" });
    const route = parseRoute(link.getAttribute("href") ?? "");
    expect(route.name).toBe("hands");
    expect(parseHandQuery(route.name === "hands" ? route.query : "")).toEqual({ sort: "recent", opponent: "Ab9//123" });
  });
});
