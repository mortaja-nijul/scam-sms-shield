import { describe, expect, it } from "vitest";

import { detectLanguage } from "@/lib/language";
import { SAMPLES } from "@/lib/samples";

describe("detectLanguage", () => {
  it("tells the three languages apart", () => {
    expect(detectLanguage("আপনার একাউন্ট ব্লক হয়ে যাবে")).toBe("bangla");
    expect(detectLanguage("Your account will be blocked today")).toBe("english");
    expect(detectLanguage("Bhai vul kore apnar bKash e taka chole geche, ferot den")).toBe("banglish");
  });

  it("returns nothing for numbers only", () => {
    expect(detectLanguage("01711 2345")).toBeNull();
  });

  it("labels every sample with its own language", () => {
    for (const sample of SAMPLES) {
      const named = /\((Bangla|English|Banglish)\)/.exec(sample.label)?.[1]?.toLowerCase();
      if (named) expect(detectLanguage(sample.text), sample.id).toBe(named);
    }
  });
});
