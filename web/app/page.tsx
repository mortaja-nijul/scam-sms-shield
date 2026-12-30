import { ArrowRight, BrainCircuit, Eye, Languages, Link2Off, LockKeyhole, ScanSearch } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SAMPLES } from "@/lib/samples";

const FEATURES = [
  {
    icon: BrainCircuit,
    title: "A trained model and security rules",
    text: "A text classifier reads the whole message, and pattern rules catch PIN and OTP requests, fees, threats and bad links.",
  },
  {
    icon: Eye,
    title: "Shows why",
    text: "Every result marks the risky words and explains each warning in English and Bangla.",
  },
  {
    icon: Languages,
    title: "Bangla, English and Banglish",
    text: "Built for the way people in Bangladesh write SMS, including Romanized Bangla and mixed text.",
  },
  {
    icon: Link2Off,
    title: "Never opens links",
    text: "Links are judged by their address alone: look-alike brands, cheap domains, shorteners and app downloads.",
  },
  {
    icon: LockKeyhole,
    title: "Private by design",
    text: "Messages are never written to server logs. History is off until you turn it on, and keeps only a masked copy that you can delete.",
  },
  {
    icon: ScanSearch,
    title: "Honest about doubt",
    text: "Each result says how sure it is, and a message that is only odd is called Suspicious, not Scam.",
  },
];

const STEPS = [
  {
    title: "Paste the SMS",
    text: "Copy the message from your phone and paste it in. The language is detected for you.",
  },
  {
    title: "Two checks run",
    text: "The model gives a probability for each kind of message, and the rules look for known scam tricks.",
  },
  {
    title: "Read the verdict",
    text: "Safe, Suspicious or Scam, with a risk score, the words that caused it and what to do next.",
  },
];

export default function HomePage() {
  const example = SAMPLES[0];
  return (
    <div className="flex flex-col gap-16">
      <section className="grid items-center gap-10 pt-6 lg:grid-cols-2">
        <div className="flex flex-col gap-5">
          <p className="text-brand text-sm font-medium">For bKash, Nagad, Rocket and bank SMS</p>
          <h1 className="text-4xl leading-tight font-semibold tracking-tight sm:text-5xl">
            Check a suspicious SMS before you reply, call or pay.
          </h1>
          <p className="text-muted max-w-xl text-lg">
            Scam SMS Shield reads a message in Bangla, English or Banglish and tells you whether it looks
            safe, suspicious or like a scam, and exactly why.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link href="/scan">
                Check a message <ArrowRight />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/learn">How scams work</Link>
            </Button>
          </div>
        </div>
        <Card className="overflow-hidden">
          <CardHeader>
            <CardDescription>Example message</CardDescription>
            <p className="border-border bg-background rounded-lg border p-3 text-sm leading-relaxed">
              {example.text}
            </p>
          </CardHeader>
          <CardContent className="flex flex-col gap-2 text-sm">
            <p className="text-scam font-semibold">Likely a scam · Fake Prize / Lottery</p>
            <ul className="text-muted list-disc space-y-1 pl-5">
              <li>Says you won a prize you never entered for.</li>
              <li>Sends you to a website that is not bKash.</li>
              <li>The model matches it to known prize scams.</li>
            </ul>
            <p className="text-muted">Do not open the link, share a PIN or OTP, or send money.</p>
          </CardContent>
        </Card>
      </section>

      <section aria-labelledby="problem">
        <h2 id="problem" className="text-2xl font-semibold">
          The problem
        </h2>
        <p className="text-muted mt-3 max-w-3xl">
          Fake prize, cashback and &ldquo;account blocked&rdquo; messages copy the style of real bKash, Nagad,
          Rocket and bank alerts. They push people to share an OTP or PIN, send a &ldquo;fee&rdquo;, return a
          &ldquo;wrong transfer&rdquo; or open a fake link. A real alert and a fake one can look almost the
          same on a phone screen.
        </p>
      </section>

      <section aria-labelledby="features">
        <h2 id="features" className="text-2xl font-semibold">
          What it does
        </h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <Card key={title}>
              <CardHeader>
                <Icon className="text-brand size-5" aria-hidden />
                <CardTitle>{title}</CardTitle>
              </CardHeader>
              <CardContent className="text-muted text-sm">{text}</CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section aria-labelledby="how">
        <h2 id="how" className="text-2xl font-semibold">
          How it works
        </h2>
        <ol className="mt-5 grid gap-4 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <li key={step.title} className="border-border bg-panel rounded-xl border p-5">
              <span className="text-brand font-mono text-sm">0{index + 1}</span>
              <p className="mt-2 font-semibold">{step.title}</p>
              <p className="text-muted mt-1 text-sm">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="border-border bg-panel rounded-xl border p-6 text-center">
        <h2 className="text-xl font-semibold">Got a message you are not sure about?</h2>
        <p className="text-muted mt-2 text-sm">Eight sample messages are ready to try on the scanner.</p>
        <Button asChild className="mt-4">
          <Link href="/scan">
            Open the scanner <ArrowRight />
          </Link>
        </Button>
      </section>
    </div>
  );
}
