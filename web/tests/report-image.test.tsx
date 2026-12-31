import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ReportCard } from "@/components/scanner/report-card";
import { imageFileName, SaveImage } from "@/components/scanner/save-image";
import type { AnalyzeResult } from "@/lib/types";

import scamJson from "./fixtures/scam.json";

const scam = scamJson as AnalyzeResult;
const MESSAGE = "Congratulations! Apni 50,000 taka bKash prize jitsechen.";

vi.mock("html-to-image", () => ({ toPng: vi.fn(async () => "data:image/png;base64,AAAA") }));

afterEach(() => vi.clearAllMocks());

describe("Report image", () => {
  it("draws the verdict, score, top reasons and helplines in English", () => {
    render(<ReportCard result={scam} message={MESSAGE} lang="en" date={new Date("2026-12-31T00:00:00Z")} />);
    const card = screen.getByTestId("report-card");
    expect(within(card).getByText("Likely a scam")).toBeInTheDocument();
    expect(within(card).getByText(scam.category.en)).toBeInTheDocument();
    expect(card).toHaveTextContent(`${scam.risk_score}/100`);
    const warnings = scam.reasons.filter((r) => r.severity !== "safe").slice(0, 3);
    for (const reason of warnings) expect(within(card).getByText(reason.title.en)).toBeInTheDocument();
    expect(within(card).getByText(scam.helplines[0].number)).toBeInTheDocument();
    expect(card).toHaveTextContent("31 December 2026");
  });

  it("draws the same card in Bangla", () => {
    render(<ReportCard result={scam} message={MESSAGE} lang="bn" />);
    const card = screen.getByTestId("report-card");
    expect(card).toHaveAttribute("lang", "bn");
    expect(within(card).getByText("সম্ভবত প্রতারণা")).toBeInTheDocument();
    expect(within(card).getByText(scam.category.bn)).toBeInTheDocument();
    expect(within(card).getByText(scam.reasons[0].title.bn)).toBeInTheDocument();
  });

  it("cuts a long message so the card keeps its size", () => {
    render(<ReportCard result={scam} message={"ক".repeat(400)} lang="bn" />);
    expect(screen.getByTestId("report-card")).toHaveTextContent(`“${"ক".repeat(219)}…”`);
  });

  it("makes a PNG, downloads it and shows it to save by hand", async () => {
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    const user = userEvent.setup();
    render(<SaveImage result={scam} message={MESSAGE} />);

    await user.click(screen.getByRole("button", { name: "Save as image" }));
    const dialog = await screen.findByRole("dialog", { name: "Report image" });
    expect(within(dialog).getByRole("img")).toHaveAttribute("src", "data:image/png;base64,AAAA");
    expect(click).toHaveBeenCalledOnce();
    expect(imageFileName(scam)).toBe(`scam-sms-shield-scam-${scam.risk_score}.png`);

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("says so when the browser cannot make the picture", async () => {
    const { toPng } = await import("html-to-image");
    vi.mocked(toPng).mockRejectedValueOnce(new Error("canvas blocked"));
    const user = userEvent.setup();
    render(<SaveImage result={scam} message={MESSAGE} />);

    await user.click(screen.getByRole("button", { name: "Save as image" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The image could not be made in this browser.",
    );
  });
});
