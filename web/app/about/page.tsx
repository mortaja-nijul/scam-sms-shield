import type { Metadata } from "next";

import { L } from "@/components/l";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { METRICS } from "@/lib/metrics";

export const metadata: Metadata = { title: "About" };

function pct(value: number) {
  return `${(value * 100).toFixed(1)}%`;
}

const STACK = [
  ["Website", "ওয়েবসাইট", "Next.js, TypeScript, Tailwind CSS, shadcn/ui and Lucide icons"],
  ["API", "এপিআই", "FastAPI and Pydantic, with typed responses and Swagger docs"],
  ["Model", "মডেল", "scikit-learn: TF-IDF word and character n-grams with Logistic Regression"],
  ["Rules", "নিয়ম", "Python patterns for OTP and PIN requests, fees, threats, links and wrong transfers"],
  ["Database", "ডেটাবেস", "SQLAlchemy with SQLite, ready for PostgreSQL through DATABASE_URL"],
  ["Tests", "টেস্ট", "pytest for the API and model, Vitest and Playwright for the website"],
];

export default function AboutPage() {
  const m = METRICS;
  return (
    <div className="flex max-w-4xl flex-col gap-10">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">
          <L en="About this project" bn="প্রকল্প সম্পর্কে" />
        </h1>
        <p className="text-muted mt-3">
          <L
            en="Scam SMS Shield is an open-source project that checks SMS written in Bangla, English and Banglish for the scams most common in Bangladesh: fake bKash, Nagad and Rocket alerts, OTP theft, fake prizes, phishing links and fake government payments. It was built by Khandokar Mortaja Nijul as a portfolio project."
            bn="স্ক্যাম এসএমএস শিল্ড একটি ওপেন-সোর্স প্রকল্প, যা বাংলা, ইংরেজি ও বাংলিশে লেখা এসএমএসে বাংলাদেশের সবচেয়ে প্রচলিত প্রতারণাগুলো খোঁজে: ভুয়া বিকাশ, নগদ ও রকেট মেসেজ, ওটিপি চুরি, ভুয়া পুরস্কার, ফিশিং লিংক আর ভুয়া সরকারি টাকা। এটি Khandokar Mortaja Nijul একটি পোর্টফোলিও প্রকল্প হিসেবে তৈরি করেছেন।"
          />
        </p>
      </div>

      <section aria-labelledby="how-it-decides">
        <h2 id="how-it-decides" className="text-2xl font-semibold">
          <L en="How it decides" bn="যেভাবে সিদ্ধান্ত নেয়" />
        </h2>
        <p className="text-muted mt-3">
          <L
            en="Two parts look at every message. A machine learning model gives a probability for four kinds of message: legitimate, promotional, suspicious and scam. Security rules look for specific tricks, like asking for an OTP or a fee, and for signs of a genuine notice, like a transaction ID. The two are combined into a risk score from 0 to 100. Under 35 is Safe, 35 to 64 is Suspicious and 65 or more is Scam. Each result shows which part caused each warning."
            bn="প্রতিটি মেসেজ দুটি অংশ দেখে। একটি মেশিন লার্নিং মডেল চার ধরনের মেসেজের সম্ভাবনা দেয়: বৈধ, প্রচারমূলক, সন্দেহজনক ও প্রতারণা। নিরাপত্তা নিয়মগুলো নির্দিষ্ট কৌশল খোঁজে, যেমন ওটিপি বা ফি চাওয়া, আর আসল নোটিশের লক্ষণ, যেমন ট্রানজেকশন আইডি। দুটি মিলিয়ে ০ থেকে ১০০ এর মধ্যে একটি ঝুঁকির মাত্রা তৈরি হয়। ৩৫ এর নিচে নিরাপদ, ৩৫ থেকে ৬৪ সন্দেহজনক আর ৬৫ বা তার বেশি প্রতারণা। প্রতিটি ফলাফলে দেখানো হয় কোন সতর্কতা কোন অংশ থেকে এসেছে।"
          />
        </p>
      </section>

      <section aria-labelledby="results">
        <h2 id="results" className="text-2xl font-semibold">
          <L en="Test results" bn="পরীক্ষার ফলাফল" />
        </h2>
        <p className="text-muted mt-3">
          <L
            en={`Measured on ${m.testRows} messages kept apart from training, written from message patterns the model never saw.`}
            bn={`প্রশিক্ষণ থেকে আলাদা রাখা ${m.testRows}টি মেসেজে মাপা হয়েছে, যেগুলো মডেলের না দেখা মেসেজের ধরন থেকে লেখা।`}
          />
        </p>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>
                <L en={`The model alone (${m.model.name})`} bn={`শুধু মডেল (${m.model.name})`} />
              </CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <dt className="text-muted">
                    <L en="Scam precision" bn="প্রতারণার প্রিসিশন" />
                  </dt>
                  <dd className="font-mono text-lg">{pct(m.model.scamPrecision)}</dd>
                </div>
                <div>
                  <dt className="text-muted">
                    <L en="Scam recall" bn="প্রতারণার রিকল" />
                  </dt>
                  <dd className="font-mono text-lg">{pct(m.model.scamRecall)}</dd>
                </div>
                <div>
                  <dt className="text-muted">
                    <L en="Scam F1" bn="প্রতারণার F1" />
                  </dt>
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
              <CardTitle>
                <L en="The full engine (model and rules)" bn="পুরো ইঞ্জিন (মডেল ও নিয়ম)" />
              </CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <dt className="text-muted">
                    <L en="Flagged precision" bn="চিহ্নিতের প্রিসিশন" />
                  </dt>
                  <dd className="font-mono text-lg">{pct(m.engine.flaggedPrecision)}</dd>
                </div>
                <div>
                  <dt className="text-muted">
                    <L en="Flagged recall" bn="চিহ্নিতের রিকল" />
                  </dt>
                  <dd className="font-mono text-lg">{pct(m.engine.flaggedRecall)}</dd>
                </div>
                <div>
                  <dt className="text-muted">
                    <L en="Flagged F1" bn="চিহ্নিতের F1" />
                  </dt>
                  <dd className="font-mono text-lg">{pct(m.engine.flaggedF1)}</dd>
                </div>
                <div>
                  <dt className="text-muted">
                    <L en="Exact verdict right" bn="সঠিক ফলাফল" />
                  </dt>
                  <dd className="font-mono text-lg">{pct(m.engine.verdictAccuracy)}</dd>
                </div>
              </dl>
              <p className="text-muted mt-3 text-xs">
                <L
                  en={`Flagged means Suspicious or Scam. Right by language: Bangla ${pct(m.engine.byLanguage.bangla)}, English ${pct(m.engine.byLanguage.english)}, Banglish ${pct(m.engine.byLanguage.banglish)}.`}
                  bn={`চিহ্নিত মানে সন্দেহজনক বা প্রতারণা। ভাষা অনুযায়ী সঠিক: বাংলা ${pct(m.engine.byLanguage.bangla)}, ইংরেজি ${pct(m.engine.byLanguage.english)}, বাংলিশ ${pct(m.engine.byLanguage.banglish)}।`}
                />
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      <section aria-labelledby="limits">
        <h2 id="limits" className="text-2xl font-semibold">
          <L en="Limits" bn="সীমাবদ্ধতা" />
        </h2>
        <ul className="text-muted mt-3 list-disc space-y-2 pl-5">
          <li>
            <L
              en="The training messages are synthetic. They were written to match real scam patterns, but they were not collected from real phones, so real-world accuracy can be lower than the numbers above."
              bn="প্রশিক্ষণের মেসেজগুলো বানানো। এগুলো আসল প্রতারণার ধরন মিলিয়ে লেখা, কিন্তু আসল ফোন থেকে সংগ্রহ করা নয়, তাই বাস্তবে নির্ভুলতা উপরের সংখ্যার চেয়ে কম হতে পারে।"
            />
          </li>
          <li>
            <L
              en="Banglish is the hardest case, because the same word can be spelled many ways."
              bn="বাংলিশ সবচেয়ে কঠিন, কারণ একই শব্দ অনেকভাবে বানান করা যায়।"
            />
          </li>
          <li>
            <L
              en="New scam tricks that look like nothing it has seen can be missed."
              bn="একদম নতুন ধরনের প্রতারণার কৌশল ধরা নাও পড়তে পারে।"
            />
          </li>
          <li>
            <L
              en="It is an AI-assisted detection tool, not a guarantee. When in doubt, call the official helpline."
              bn="এটি এআই-সহায়ক যাচাই, নিশ্চয়তা নয়। সন্দেহ হলে অফিসিয়াল হেল্পলাইনে ফোন করুন।"
            />
          </li>
        </ul>
      </section>

      <section aria-labelledby="privacy">
        <h2 id="privacy" className="text-2xl font-semibold">
          <L en="Privacy" bn="গোপনীয়তা" />
        </h2>
        <p className="text-muted mt-3">
          <L
            en="The text you paste is sent to the API and checked. The API does not write message text to its logs, and links in a message are never opened. Saving is off until you turn on “Save to my history”. Then a copy with phone numbers, codes, ids, emails and link paths masked is kept for 30 days under a random id made by your browser. The server stores only a hash of that id. You can delete one scan or all of them on the History page."
            bn="আপনি যা পেস্ট করেন তা এপিআইতে পাঠিয়ে যাচাই করা হয়। এপিআই মেসেজের লেখা লগে রাখে না, আর মেসেজের লিংক কখনো খোলা হয় না। “আমার ইতিহাসে রাখুন” চালু না করা পর্যন্ত কিছু সংরক্ষণ হয় না। চালু করলে ফোন নম্বর, কোড, আইডি, ইমেইল আর লিংকের অংশ লুকিয়ে একটি কপি ৩০ দিন রাখা হয়, আপনার ব্রাউজারের তৈরি একটি এলোমেলো আইডির অধীনে। সার্ভার শুধু সেই আইডির হ্যাশ রাখে। ইতিহাস পেজে একটি বা সবগুলো যাচাই মুছে দিতে পারেন।"
          />
        </p>
      </section>

      <section aria-labelledby="stack">
        <h2 id="stack" className="text-2xl font-semibold">
          <L en="Technology" bn="প্রযুক্তি" />
        </h2>
        <dl className="divide-border border-border bg-panel mt-3 divide-y rounded-xl border">
          {STACK.map(([name, nameBn, value]) => (
            <div key={name} className="grid gap-1 px-4 py-3 text-sm sm:grid-cols-[140px_1fr]">
              <dt className="font-medium">
                <L en={name} bn={nameBn} />
              </dt>
              <dd className="text-muted">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-sm">
          <L en="Source code:" bn="সোর্স কোড:" />{" "}
          <a className="text-brand hover:underline" href="https://github.com/mortaja-nijul/scam-sms-shield">
            github.com/mortaja-nijul/scam-sms-shield
          </a>
        </p>
      </section>
    </div>
  );
}
