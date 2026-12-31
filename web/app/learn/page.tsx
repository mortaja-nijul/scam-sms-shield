import { ArrowRight, CircleAlert, CircleCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Helplines } from "@/components/helplines";
import { L } from "@/components/l";
import { Button } from "@/components/ui/button";
import { TOPICS } from "@/lib/education";
import { TOPICS_BN } from "@/lib/education-bn";

export const metadata: Metadata = { title: "Learn" };

function BilingualList({ en, bn, className }: { en: string[]; bn: string[]; className: string }) {
  return (
    <>
      <ul data-l="en" className={className}>
        {en.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      <ul data-l="bn" lang="bn" className={className}>
        {bn.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </>
  );
}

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
                <L
                  en={topic.title.replace(/^How (to )?/, "").replace(/^./, (c) => c.toUpperCase())}
                  bn={topic.titleBn}
                />
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <div className="flex flex-col gap-10">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">
            <L en="Security education center" bn="নিরাপত্তা শিক্ষা কেন্দ্র" />
          </h1>
          <p className="text-muted mt-2 max-w-2xl">
            <L
              en="How the most common SMS scams in Bangladesh work, how to spot them, and what to do if you were caught. All example messages are made up."
              bn="বাংলাদেশে সবচেয়ে বেশি দেখা এসএমএস প্রতারণাগুলো কীভাবে হয়, কীভাবে চিনবেন, আর ফাঁদে পড়লে কী করবেন। সব উদাহরণ মেসেজ বানানো।"
            />
          </p>
        </div>
        {TOPICS.map((topic) => {
          const bn = TOPICS_BN[topic.id];
          return (
            <section
              key={topic.id}
              id={topic.id}
              aria-labelledby={`${topic.id}-title`}
              className="scroll-mt-20"
            >
              <h2 id={`${topic.id}-title`} className="text-2xl font-semibold">
                <L en={topic.title} bn={topic.titleBn} />
              </h2>
              <p className="mt-3 max-w-3xl">
                <L en={topic.summary} bn={bn.summary} />
              </p>
              <ol data-l="en" className="text-muted mt-4 list-decimal space-y-1.5 pl-5">
                {topic.howItWorks.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
              <ol data-l="bn" lang="bn" className="text-muted mt-4 list-decimal space-y-1.5 pl-5">
                {bn.howItWorks.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
              <figure className="border-border bg-panel mt-4 rounded-lg border p-4">
                <figcaption className="text-muted mb-2 text-xs font-medium uppercase">
                  <L en="Example SMS" bn="উদাহরণ এসএমএস" />
                </figcaption>
                <blockquote className="font-mono text-sm leading-relaxed break-words">
                  {topic.example}
                </blockquote>
              </figure>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <div>
                  <h3 className="flex items-center gap-2 font-medium">
                    <CircleAlert className="text-scam size-4" aria-hidden />
                    <L en="Warning signs" bn="সতর্কতার লক্ষণ" />
                  </h3>
                  <BilingualList
                    en={topic.redFlags}
                    bn={bn.redFlags}
                    className="text-muted mt-2 list-disc space-y-1.5 pl-5 text-sm"
                  />
                </div>
                <div>
                  <h3 className="flex items-center gap-2 font-medium">
                    <CircleCheck className="text-safe size-4" aria-hidden />
                    <L en="What to do" bn="কী করবেন" />
                  </h3>
                  <BilingualList
                    en={topic.whatToDo}
                    bn={bn.whatToDo}
                    className="text-muted mt-2 list-disc space-y-1.5 pl-5 text-sm"
                  />
                </div>
              </div>
            </section>
          );
        })}
        <section aria-labelledby="helplines" className="border-border bg-panel rounded-xl border p-5">
          <h2 id="helplines" className="text-xl font-semibold">
            <L en="Official helplines" bn="অফিসিয়াল হেল্পলাইন" />
          </h2>
          <p className="text-muted mt-1 mb-4 text-sm">
            <L
              en="Call these numbers yourself. Never call back a number from an SMS."
              bn="এই নম্বরগুলোতে নিজে ফোন করুন। এসএমএসে দেওয়া কোনো নম্বরে কখনো ফোন করবেন না।"
            />
          </p>
          <Helplines />
          <Button asChild variant="outline" className="mt-5">
            <Link href="/scan">
              <L en="Check a message" bn="মেসেজ যাচাই করুন" /> <ArrowRight />
            </Link>
          </Button>
        </section>
      </div>
    </div>
  );
}
