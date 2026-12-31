import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

import { METRICS } from "@/lib/metrics";

const root = resolve(__dirname, "../..");
const read = (path: string) => JSON.parse(readFileSync(resolve(root, path), "utf8"));

describe("metrics shown on the About page", () => {
  it("match the model report", () => {
    const model = read("backend/models/metrics_v2.json").test;
    expect(METRICS.model.scamPrecision).toBe(model.scam_vs_rest.precision);
    expect(METRICS.model.scamRecall).toBe(model.scam_vs_rest.recall);
    expect(METRICS.model.scamF1).toBe(model.scam_vs_rest.f1);
    expect(METRICS.model.scamRocAuc).toBe(model.scam_roc_auc);
  });

  it("match the full engine report on the test split", () => {
    const engine = read("ml/reports/engine_test.json");
    expect(METRICS.testRows).toBe(engine.rows);
    expect(METRICS.engine.flaggedPrecision).toBe(engine.hybrid.precision);
    expect(METRICS.engine.flaggedRecall).toBe(engine.hybrid.recall);
    expect(METRICS.engine.flaggedF1).toBe(engine.hybrid.f1);
    expect(METRICS.engine.verdictAccuracy).toBe(engine.verdict_accuracy);
    expect(METRICS.engine.byLanguage).toEqual(engine.hybrid_accuracy_by_language);
  });
});
