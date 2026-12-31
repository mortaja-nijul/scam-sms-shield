import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { HistoryList } from "@/components/history/history-list";
import { LangToggle } from "@/components/lang-toggle";
import { Scanner } from "@/components/scanner/scanner";
import { TOPICS } from "@/lib/education";
import { TOPICS_BN } from "@/lib/education-bn";
import { SAMPLES } from "@/lib/samples";

import { HISTORY_ITEMS } from "./fixtures/history";
import scam from "./fixtures/scam.json";

afterEach(() => vi.unstubAllGlobals());

describe("Bangla interface", () => {
  it("switches the language, remembers it and switches back", async () => {
    const user = userEvent.setup();
    render(
      <>
        <LangToggle />
        <Scanner />
      </>,
    );
    expect(screen.getByRole("button", { name: "Scan message" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "বাংলায় দেখুন" }));
    expect(document.documentElement.dataset.lang).toBe("bn");
    expect(document.documentElement.lang).toBe("bn");
    expect(localStorage.getItem("sss-lang")).toBe("bn");
    expect(screen.getByRole("button", { name: "মেসেজ যাচাই করুন" })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "এসএমএস পেস্ট করুন" })).toHaveAttribute(
      "placeholder",
      "বিকাশ, নগদ, রকেট, ব্যাংক বা যেকোনো এসএমএস এখানে পেস্ট করুন…",
    );

    await user.click(screen.getByRole("button", { name: "Switch to English" }));
    expect(document.documentElement.dataset.lang).toBeUndefined();
    expect(localStorage.getItem("sss-lang")).toBe("en");
    expect(screen.getByRole("button", { name: "Scan message" })).toBeInTheDocument();
  });

  it("shows a result with Bangla text first", async () => {
    document.documentElement.dataset.lang = "bn";
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation(() => Promise.resolve(new Response(JSON.stringify(scam), { status: 200 }))),
    );
    const user = userEvent.setup();
    render(<Scanner />);

    await user.type(screen.getByRole("textbox", { name: "এসএমএস পেস্ট করুন" }), SAMPLES[0].text);
    await user.click(screen.getByRole("button", { name: "মেসেজ যাচাই করুন" }));

    expect(await screen.findByRole("heading", { name: "সম্ভবত প্রতারণা" })).toBeInTheDocument();
    expect(screen.getByRole("meter", { name: "ঝুঁকির মাত্রা" })).toHaveAttribute(
      "aria-valuetext",
      `১০০ এর মধ্যে ${scam.risk_score}`,
    );
    const advice = screen.getByText(scam.advice.bn[0]).closest("ul")!;
    expect(advice).toHaveAttribute("lang", "bn");
    expect(advice.compareDocumentPosition(screen.getByText(scam.advice.en[0]))).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });

  it("shows saved reasons in Bangla when the server has them", async () => {
    document.documentElement.dataset.lang = "bn";
    const items = HISTORY_ITEMS.map((item) => ({
      ...item,
      reasons: item.reasons.map((r) => ({ ...r, title_bn: `বাংলা: ${r.title}` })),
    }));
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(JSON.stringify({ items, total: 2, limit: 20, offset: 0 }))),
    );
    render(<HistoryList />);

    expect(await screen.findByText("2টি সংরক্ষিত যাচাই। ফোন নম্বর, কোড ও আইডি লুকানো আছে।")).toBeInTheDocument();
    const first = screen.getAllByRole("listitem").find((li) => li.querySelector("time"))!;
    expect(within(first).getByText("ওটিপি / পিন চুরি")).toBeInTheDocument();
    expect(within(first).getByText(`বাংলা: ${HISTORY_ITEMS[0].reasons[0].title}`)).toBeInTheDocument();
  });

  it("has a Bangla line for every English line on the Learn page", () => {
    for (const topic of TOPICS) {
      const bn = TOPICS_BN[topic.id];
      expect(bn, topic.id).toBeDefined();
      expect(bn.howItWorks).toHaveLength(topic.howItWorks.length);
      expect(bn.redFlags).toHaveLength(topic.redFlags.length);
      expect(bn.whatToDo).toHaveLength(topic.whatToDo.length);
    }
  });
});
