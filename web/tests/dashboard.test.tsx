import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Dashboard } from "@/components/dashboard/dashboard";

import { HISTORY_ITEMS, makeStats } from "./fixtures/history";

function route(stats: ReturnType<typeof makeStats>, everyone = makeStats({ scope: "all", total: 10 })) {
  return vi
    .fn()
    .mockImplementation((url: string) =>
      Promise.resolve(
        new Response(
          JSON.stringify(
            url.includes("/statistics")
              ? url.includes("scope=all")
                ? everyone
                : stats
              : { items: HISTORY_ITEMS, total: 2, limit: 5, offset: 0 },
          ),
        ),
      ),
    );
}

beforeEach(() => localStorage.clear());
afterEach(() => vi.unstubAllGlobals());

describe("Dashboard", () => {
  it("shows totals, charts and recent scans from real statistics", async () => {
    vi.stubGlobal("fetch", route(makeStats()));
    render(<Dashboard />);

    const totals = await screen.findByRole("region", { name: "Totals" });
    expect(within(totals).getByText("Messages analyzed").closest("p")!.nextSibling).toHaveTextContent("3");
    expect(within(totals).getByText("Likely a scam").closest("p")!.nextSibling).toHaveTextContent("2");
    expect(within(totals).getByText("67% of all")).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: /Scans by language: Bangla 1, English 2, Banglish 0/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: /Flagged scans by type: OTP \/ PIN Theft 1/ }),
    ).toBeInTheDocument();
    expect(screen.getByRole("img", { name: /Scans by risk score: 0 to 9 1/ })).toBeInTheDocument();
    expect(screen.getByText("Your recent scans")).toBeInTheDocument();
  });

  it("switches to everyone's numbers", async () => {
    const fetcher = route(makeStats());
    vi.stubGlobal("fetch", fetcher);
    const user = userEvent.setup();
    render(<Dashboard />);
    await screen.findByRole("region", { name: "Totals" });
    await user.click(screen.getByRole("button", { name: "Everyone" }));
    const totals = await screen.findByRole("region", { name: "Totals" });
    expect(within(totals).getByText("Messages analyzed").closest("p")!.nextSibling).toHaveTextContent("10");
    expect(fetcher.mock.calls.some(([url]) => String(url).includes("scope=all"))).toBe(true);
  });

  it("says so when nothing is saved yet", async () => {
    vi.stubGlobal("fetch", route(makeStats({ total: 0 })));
    render(<Dashboard />);
    expect(await screen.findByText(/No saved scans yet/)).toBeInTheDocument();
  });
});
