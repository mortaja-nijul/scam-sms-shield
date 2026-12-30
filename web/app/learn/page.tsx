import { ArrowRight, CircleAlert, CircleCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Helplines } from "@/components/helplines";
import { Button } from "@/components/ui/button";
import { TOPICS } from "@/lib/education";

export const metadata: Metadata = { title: "Learn" };

export default function LearnPage() {
  return (
    <div className="grid gap-10 lg:grid-cols-[200px_minmax(0,1fr)]">
      <nav aria-label="Topics" className="hidden lg:block">
        <ul className="sticky top-20 flex flex-col gap-1 text-sm">
          {TOPICS.map((topic) => (
            <li key={topic.id}>
              <a
                href={`#${topic.id}`}
                className="text-muted hover:bg-panel-2 hover:text-foreground block rounded-md px-2 py-1.5"
              >
                {topic.title.replace(/^How (to )?/, "").replace(/^./, (c) => c.toUpperCase())}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <div className="flex flex-col gap-10">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Security education center</h1>
          <p className="text-muted mt-2 max-w-2xl">
            How the most common SMS scams in Bangladesh work, how to spot them, and what to do if you were
            caught. All example messages are made up.
          </p>
        </div>
        {TOPICS.map((topic) => (
          <section
            key={topic.id}
            id={topic.id}
            aria-labelledby={`${topic.id}-title`}
            className="scroll-mt-20"
          >
            <h2 id={`${topic.id}-title`} className="text-2xl font-semibold">
              {topic.title}
            </h2>
            <p lang="bn" className="text-muted text-sm">
              {topic.titleBn}
            </p>
            <p className="mt-3 max-w-3xl">{topic.summary}</p>
            <ol className="text-muted mt-4 list-decimal space-y-1.5 pl-5">
              {topic.howItWorks.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            <figure className="border-border bg-panel mt-4 rounded-lg border p-4">
              <figcaption className="text-muted mb-2 text-xs font-medium uppercase">Example SMS</figcaption>
              <blockquote className="font-mono text-sm leading-relaxed break-words">
                {topic.example}
              </blockquote>
            </figure>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div>
                <h3 className="flex items-center gap-2 font-medium">
                  <CircleAlert className="text-scam size-4" aria-hidden />
                  Warning signs
                </h3>
                <ul className="text-muted mt-2 list-disc space-y-1.5 pl-5 text-sm">
                  {topic.redFlags.map((flag) => (
                    <li key={flag}>{flag}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="flex items-center gap-2 font-medium">
                  <CircleCheck className="text-safe size-4" aria-hidden />
                  What to do
                </h3>
                <ul className="text-muted mt-2 list-disc space-y-1.5 pl-5 text-sm">
                  {topic.whatToDo.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        ))}
        <section aria-labelledby="helplines" className="border-border bg-panel rounded-xl border p-5">
          <h2 id="helplines" className="text-xl font-semibold">
            Official helplines
          </h2>
          <p className="text-muted mt-1 mb-4 text-sm">
            Call these numbers yourself. Never call back a number from an SMS.
          </p>
          <Helplines />
          <Button asChild variant="outline" className="mt-5">
            <Link href="/scan">
              Check a message <ArrowRight />
            </Link>
          </Button>
        </section>
      </div>
    </div>
  );
}
