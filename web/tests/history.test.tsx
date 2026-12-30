import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { HistoryList } from "@/components/history/history-list";

import { HISTORY_ITEMS } from "./fixtures/history";

function json(body: unknown, status = 200) {
  return new Response(status === 204 ? null : JSON.stringify(body), { status });
}

beforeEach(() => localStorage.clear());
afterEach(() => vi.unstubAllGlobals());

describe("HistoryList", () => {
  it("lists saved scans newest first with masked text and reasons", async () => {
    const fetcher = vi.fn().mockResolvedValue(json({ items: HISTORY_ITEMS, total: 2, limit: 20, offset: 0 }));
    vi.stubGlobal("fetch", fetcher);
    render(<HistoryList />);

    expect(
      await screen.findByText("2 saved scans. Phone numbers, codes and ids are hidden."),
    ).toBeInTheDocument();
    const items = screen.getAllByRole("listitem").filter((li) => li.querySelector("time"));
    expect(items).toHaveLength(2);
    expect(within(items[0]).getByText("Likely a scam")).toBeInTheDocument();
    expect(within(items[0]).getByText("OTP / PIN Theft")).toBeInTheDocument();
    expect(within(items[0]).getByText(/\[phone\]/)).toBeInTheDocument();
    expect(within(items[0]).getByText("1 reason")).toBeInTheDocument();
    const headers = new Headers(fetcher.mock.calls[0][1].headers);
    expect(headers.get("X-Client-Id")).toBe(localStorage.getItem("sss-client-id"));
  });

  it("deletes one scan", async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(json({ items: HISTORY_ITEMS, total: 2, limit: 20, offset: 0 }))
      .mockResolvedValueOnce(json(null, 204));
    vi.stubGlobal("fetch", fetcher);
    const user = userEvent.setup();
    render(<HistoryList />);

    const buttons = await screen.findAllByRole("button", { name: /Delete the scan from/ });
    await user.click(buttons[0]);
    await waitFor(() =>
      expect(screen.getByText("1 saved scan. Phone numbers, codes and ids are hidden.")).toBeInTheDocument(),
    );
    expect(fetcher.mock.calls[1][0]).toMatch(/\/api\/v1\/history\/a1$/);
    expect(fetcher.mock.calls[1][1].method).toBe("DELETE");
  });

  it("asks before clearing everything", async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(json({ items: HISTORY_ITEMS, total: 2, limit: 20, offset: 0 }))
      .mockResolvedValueOnce(json({ deleted: 2 }));
    vi.stubGlobal("fetch", fetcher);
    const user = userEvent.setup();
    render(<HistoryList />);

    await user.click(await screen.findByRole("button", { name: "Clear history" }));
    expect(screen.getByText("Delete all 2 saved scans?")).toBeInTheDocument();
    expect(fetcher).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole("button", { name: "Delete all" }));
    expect(await screen.findByText("No saved scans yet.")).toBeInTheDocument();
    expect(fetcher.mock.calls[1][0]).toMatch(/\/api\/v1\/history$/);
  });

  it("filters by verdict", async () => {
    const fetcher = vi
      .fn()
      .mockImplementation((url: string) =>
        Promise.resolve(
          json(
            url.includes("verdict=SCAM")
              ? { items: [HISTORY_ITEMS[0]], total: 1, limit: 20, offset: 0 }
              : { items: HISTORY_ITEMS, total: 2, limit: 20, offset: 0 },
          ),
        ),
      );
    vi.stubGlobal("fetch", fetcher);
    const user = userEvent.setup();
    render(<HistoryList />);
    await screen.findByText(/2 saved scans/);
    await user.click(screen.getByRole("button", { name: "Scam" }));
    expect(await screen.findByText(/1 saved scan\./)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Scam" })).toHaveAttribute("aria-pressed", "true");
  });

  it("shows an empty state with a way to the scanner", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(json({ items: [], total: 0, limit: 20, offset: 0 })));
    render(<HistoryList />);
    expect(await screen.findByText("No saved scans yet.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Check a message/ })).toHaveAttribute("href", "/scan");
  });

  it("explains when the service cannot be reached", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    render(<HistoryList />);
    expect(await screen.findByRole("alert")).toHaveTextContent("The service could not be reached.");
  });
});
