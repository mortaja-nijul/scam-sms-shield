import type { Metadata } from "next";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { METRICS } from "@/lib/metrics";

export const metadata: Metadata = { title: "About" };

function pct(value: number) {
  return `${(value * 100).toFixed(1)}%`;
}

const STACK = [
  ["Website", "Next.js, TypeScript, Tailwind CSS, shadcn/ui and Lucide icons"],
  ["API", "FastAPI and Pydantic, with typed responses and Swagger docs"],
  ["Model", "scikit-learn: TF-IDF word and character n-grams with Logistic Regression"],
  ["Rules", "Python patterns for OTP and PIN requests, fees, threats, links and wrong transfers"],
  ["Database", "SQLAlchemy with SQLite, ready for PostgreSQL through DATABASE_URL"],
  ["Tests", "pytest for the API and model, Vitest for the website"],
];

export default function AboutPage() {
  const m = METRICS;
  return (
    <div className="flex max-w-4xl flex-col gap-10">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">About this project</h1>
        <p className="text-muted mt-3">
          Scam SMS Shield is an open-source project that checks SMS written in Bangla, English and Banglish
          for the scams most common in Bangladesh: fake bKash, Nagad and Rocket alerts, OTP theft, fake
          prizes, phishing links and fake government payments. It was built by Khandokar Mortaja Nijul as a
          portfolio project.
        </p>
      </div>

      <section aria-labelledby="how-it-decides">
        <h2 id="how-it-decides" className="text-2xl font-semibold">
          How it decides
        </h2>
        <p className="text-muted mt-3">
          Two parts look at every message. A machine learning model gives a probability for four kinds of
          message: legitimate, promotional, suspicious and scam. Security rules look for specific tricks, like
          asking for an OTP or a fee, and for signs of a genuine notice, like a transaction ID. The two are
          combined into a risk score from 0 to 100. Under 35 is Safe, 35 to 64 is Suspicious and 65 or more is
          Scam. Each result shows which part caused each warning.
        </p>
      </section>

      <section aria-labelledby="results">
        <h2 id="results" className="text-2xl font-semibold">
          Test results
        </h2>
        <p className="text-muted mt-3">
          Measured on {m.testRows} messages kept apart from training, written from message patterns the model
          never saw.
        </p>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>The model alone ({m.model.name})</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <dt className="text-muted">Scam precision</dt>
                  <dd className="font-mono text-lg">{pct(m.model.scamPrecision)}</dd>
                </div>
                <div>
                  <dt className="text-muted">Scam recall</dt>
                  <dd className="font-mono text-lg">{pct(m.model.scamRecall)}</dd>
                </div>
                <div>
                  <dt className="text-muted">Scam F1</dt>
                  <dd className="font-mono text-lg">{pct(m.model.scamF1)}</dd>
                </div>
                <div>
                  <dt className="text-muted">ROC-AUC</dt>
                  <dd className="font-mono text-lg">{m.model.scamRocAuc.toFixed(3)}</dd>
                </div>
              </dl>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>The full engine (model and rules)</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <dt className="text-muted">Flagged precision</dt>
                  <dd className="font-mono text-lg">{pct(m.engine.flaggedPrecision)}</dd>
                </div>
                <div>
                  <dt className="text-muted">Flagged recall</dt>
                  <dd className="font-mono text-lg">{pct(m.engine.flaggedRecall)}</dd>
                </div>
                <div>
                  <dt className="text-muted">Flagged F1</dt>
                  <dd className="font-mono text-lg">{pct(m.engine.flaggedF1)}</dd>
                </div>
                <div>
                  <dt className="text-muted">Exact verdict right</dt>
                  <dd className="font-mono text-lg">{pct(m.engine.verdictAccuracy)}</dd>
                </div>
              </dl>
              <p className="text-muted mt-3 text-xs">
                Flagged means Suspicious or Scam. Right by language: Bangla {pct(m.engine.byLanguage.bangla)},
                English {pct(m.engine.byLanguage.english)}, Banglish {pct(m.engine.byLanguage.banglish)}.
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      <section aria-labelledby="limits">
        <h2 id="limits" className="text-2xl font-semibold">
          Limits
        </h2>
        <ul className="text-muted mt-3 list-disc space-y-2 pl-5">
          <li>
            The training messages are synthetic. They were written to match real scam patterns, but they were
            not collected from real phones, so real-world accuracy can be lower than the numbers above.
          </li>
          <li>Banglish is the hardest case, because the same word can be spelled many ways.</li>
          <li>New scam tricks that look like nothing it has seen can be missed.</li>
          <li>
            It is an AI-assisted detection tool, not a guarantee. When in doubt, call the official helpline.
          </li>
        </ul>
      </section>

      <section aria-labelledby="privacy">
        <h2 id="privacy" className="text-2xl font-semibold">
          Privacy
        </h2>
        <p className="text-muted mt-3">
          The text you paste is sent to the API and checked. The API does not write message text to its logs,
          and links in a message are never opened. Saving is off until you turn on &ldquo;Save to my
          history&rdquo;. Then a copy with phone numbers, codes, ids, emails and link paths masked is kept for
          30 days under a random id made by your browser. The server stores only a hash of that id. You can
          delete one scan or all of them on the History page.
        </p>
      </section>

      <section aria-labelledby="stack">
        <h2 id="stack" className="text-2xl font-semibold">
          Technology
        </h2>
        <dl className="divide-border border-border bg-panel mt-3 divide-y rounded-xl border">
          {STACK.map(([name, value]) => (
            <div key={name} className="grid gap-1 px-4 py-3 text-sm sm:grid-cols-[140px_1fr]">
              <dt className="font-medium">{name}</dt>
              <dd className="text-muted">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-sm">
          Source code:{" "}
          <a className="text-brand hover:underline" href="https://github.com/mortaja-nijul/scam-sms-shield">
            github.com/mortaja-nijul/scam-sms-shield
          </a>
        </p>
      </section>
    </div>
  );
}
