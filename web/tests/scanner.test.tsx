import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Scanner } from "@/components/scanner/scanner";
import { SAMPLES } from "@/lib/samples";

import safe from "./fixtures/safe.json";
import scam from "./fixtures/scam.json";

const SCAM_TEXT = SAMPLES[0].text;

function mockFetch(status: number, body: unknown) {
  const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status }));
  vi.stubGlobal("fetch", fetcher);
  return fetcher;
}

afterEach(() => vi.unstubAllGlobals());

describe("Scanner", () => {
  it("shows the verdict, the marked words and the links for a scam", async () => {
    mockFetch(200, scam);
    const user = userEvent.setup();
    render(<Scanner />);

    await user.type(screen.getByRole("textbox", { name: "Paste the SMS" }), SCAM_TEXT);
    expect(screen.getByText("Detected: Banglish")).toBeInTheDocument();
    expect(screen.getByText(`${Array.from(SCAM_TEXT).length} / 2000`)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Scan message" }));

    expect(await screen.findByRole("heading", { name: "Likely a scam" })).toBeInTheDocument();
    expect(screen.getByRole("meter", { name: "Risk score" })).toHaveAttribute(
      "aria-valuenow",
      String(scam.risk_score),
    );
    expect(screen.getByText("Fake Prize / Lottery")).toBeInTheDocument();
    const marks = document.querySelectorAll("mark");
    expect(Array.from(marks).map((m) => m.textContent)).toEqual(scam.highlights.map((h) => h.text));
    expect(screen.getByText("Links are read as text only. They are never opened.")).toBeInTheDocument();
    expect(screen.getAllByText("Security rule").length).toBeGreaterThan(0);
    expect(screen.getAllByText("ML model").length).toBeGreaterThan(0);
  });

  it("calls a genuine OTP safe and lists the helplines it returns", async () => {
    mockFetch(200, safe);
    const user = userEvent.setup();
    render(<Scanner />);
    await user.click(screen.getByRole("button", { name: /Real bKash OTP/ }));

    expect(await screen.findByRole("heading", { name: "Looks safe" })).toBeInTheDocument();
    const links = screen.getAllByRole("link");
    for (const line of safe.helplines) {
      expect(links.some((link) => link.getAttribute("href") === `tel:${line.number}`)).toBe(true);
    }
  });

  it("sends the language chosen by hand", async () => {
    const fetcher = mockFetch(200, safe);
    const user = userEvent.setup();
    render(<Scanner />);
    await user.type(screen.getByRole("textbox", { name: "Paste the SMS" }), "hello there");
    await user.click(screen.getByRole("combobox"));
    await user.click(await screen.findByRole("option", { name: "Bangla" }));
    await user.click(screen.getByRole("button", { name: "Scan message" }));
    await screen.findByRole("heading", { name: "Looks safe" });
    expect(JSON.parse(fetcher.mock.calls[0][1].body).language).toBe("bangla");
  });

  it("explains a rate limit in plain words", async () => {
    mockFetch(429, { error: { code: "rate_limited", message: "Too many requests" } });
    const user = userEvent.setup();
    render(<Scanner />);
    await user.type(screen.getByRole("textbox", { name: "Paste the SMS" }), "hello");
    await user.click(screen.getByRole("button", { name: "Scan message" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Too many checks in a short time");
  });

  it("blocks a message over the limit and clears everything", async () => {
    const user = userEvent.setup();
    render(<Scanner />);
    const box = screen.getByRole("textbox", { name: "Paste the SMS" });
    await user.click(box);
    await user.paste("a".repeat(2001));
    expect(screen.getByRole("button", { name: "Scan message" })).toBeDisabled();
    expect(box).toHaveAttribute("aria-invalid", "true");
    await user.click(screen.getByRole("button", { name: "Clear" }));
    expect(box).toHaveValue("");
  });

  it("offers a chip for every sample", () => {
    render(<Scanner />);
    const group = screen.getByText("Or try a sample").closest("p")!.parentElement!;
    expect(within(group).getAllByRole("button")).toHaveLength(SAMPLES.length);
  });
});
