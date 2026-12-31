// Evaluation results shown on the About page. They are copied from
// backend/models/metrics_v2.json and ml/reports/engine_test.json, and
// tests/metrics.test.ts fails if the copy drifts from those files.
export const METRICS = {
  testRows: 565,
  model: {
    name: "Logistic Regression",
    scamPrecision: 0.9872,
    scamRecall: 0.9062,
    scamF1: 0.945,
    scamRocAuc: 0.9762,
  },
  engine: {
    flaggedPrecision: 0.9367,
    flaggedRecall: 0.9397,
    flaggedF1: 0.9382,
    verdictAccuracy: 0.8867,
    byLanguage: { bangla: 0.989, banglish: 0.851, english: 0.9737 },
  },
} as const;
