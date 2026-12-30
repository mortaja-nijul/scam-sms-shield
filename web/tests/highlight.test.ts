import { describe, expect, it } from "vitest";

import { splitByHighlights } from "@/lib/highlight";
import type { Highlight } from "@/lib/types";

const span = (start: number, end: number, text: string): Highlight => ({
  start,
  end,
  text,
  reason_id: "otp_request",
  severity: "high",
});

describe("splitByHighlights", () => {
  it("splits plain text around a span", () => {
    const segments = splitByHighlights("send the OTP now", [span(9, 12, "OTP")]);
    expect(segments.map((s) => s.text)).toEqual(["send the ", "OTP", " now"]);
    expect(segments[1].highlight?.reason_id).toBe("otp_request");
  });

  it("counts code points, so an emoji before the span does not shift it", () => {
    // Python counts the emoji as one character; JavaScript counts it as two.
    const text = "🎉 OTP din";
    const segments = splitByHighlights(text, [span(2, 5, "OTP")]);
    expect(segments.find((s) => s.highlight)?.text).toBe("OTP");
  });

  it("drops spans that overlap or fall outside the text", () => {
    const segments = splitByHighlights("abcdef", [span(0, 3, "abc"), span(2, 4, "cd"), span(4, 99, "x")]);
    expect(segments.map((s) => s.text)).toEqual(["abc", "def"]);
  });

  it("keeps Bangla text whole", () => {
    const text = "ওটিপি কোডটি বলুন";
    const segments = splitByHighlights(text, [span(0, 5, "ওটিপি")]);
    expect(segments.map((s) => s.text).join("")).toBe(text);
    expect(segments[0].text).toBe("ওটিপি");
  });
});
