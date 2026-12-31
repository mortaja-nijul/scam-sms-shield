import { ArrowRight, BrainCircuit, Eye, Languages, Link2Off, LockKeyhole, ScanSearch } from "lucide-react";
import Link from "next/link";

import { L } from "@/components/l";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SAMPLES } from "@/lib/samples";

const FEATURES = [
  {
    icon: BrainCircuit,
    title: "A trained model and security rules",
    titleBn: "প্রশিক্ষিত মডেল ও নিরাপত্তা নিয়ম",
    text: "A text classifier reads the whole message, and pattern rules catch PIN and OTP requests, fees, threats and bad links.",
    textBn: "একটি টেক্সট মডেল পুরো মেসেজ পড়ে, আর প্যাটার্ন নিয়মগুলো পিন ও ওটিপি চাওয়া, ফি, হুমকি ও খারাপ লিংক ধরে।",
  },
  {
    icon: Eye,
    title: "Shows why",
    titleBn: "কারণ দেখায়",
    text: "Every result marks the risky words and explains each warning in English and Bangla.",
    textBn: "প্রতিটি ফলাফলে ঝুঁকিপূর্ণ শব্দ চিহ্নিত থাকে, আর প্রতিটি সতর্কতা বাংলা ও ইংরেজিতে বোঝানো হয়।",
  },
  {
    icon: Languages,
    title: "Bangla, English and Banglish",
    titleBn: "বাংলা, ইংরেজি ও বাংলিশ",
    text: "Built for the way people in Bangladesh write SMS, including Romanized Bangla and mixed text.",
    textBn: "বাংলাদেশে মানুষ যেভাবে এসএমএস লেখে, রোমান হরফে বাংলা আর মিশ্র লেখাসহ, সেভাবেই তৈরি।",
  },
  {
    icon: Link2Off,
    title: "Never opens links",
    titleBn: "লিংক কখনো খোলে না",
    text: "Links are judged by their address alone: look-alike brands, cheap domains, shorteners and app downloads.",
    textBn: "লিংক শুধু ঠিকানা দেখে যাচাই হয়: নকল ব্র্যান্ড নাম, সস্তা ডোমেইন, শর্টেনার ও অ্যাপ ডাউনলোড।",
  },
  {
    icon: LockKeyhole,
    title: "Private by design",
    titleBn: "গোপনীয়তা শুরু থেকেই",
    text: "Messages are never written to server logs. History is off until you turn it on, and keeps only a masked copy that you can delete.",
    textBn:
      "মেসেজ কখনো সার্ভারের লগে লেখা হয় না। আপনি চালু না করলে ইতিহাস বন্ধ থাকে, আর চালু করলেও শুধু তথ্য লুকানো একটি কপি থাকে, যা আপনি মুছতে পারেন।",
  },
  {
    icon: ScanSearch,
    title: "Honest about doubt",
    titleBn: "সন্দেহের কথা খোলাখুলি",
    text: "Each result says how sure it is, and a message that is only odd is called Suspicious, not Scam.",
    textBn: "প্রতিটি ফলাফল জানায় এটি কতটা নিশ্চিত, আর শুধু অদ্ভুত মেসেজকে প্রতারণা নয়, সন্দেহজনক বলা হয়।",
  },
];

const STEPS = [
  {
    title: "Paste the SMS",
    titleBn: "এসএমএস পেস্ট করুন",
    text: "Copy the message from your phone and paste it in. The language is detected for you.",
    textBn: "ফোন থেকে মেসেজটি কপি করে পেস্ট করুন। ভাষা নিজে থেকেই শনাক্ত হবে।",
  },
  {
    title: "Two checks run",
    titleBn: "দুটি যাচাই চলে",
    text: "The model gives a probability for each kind of message, and the rules look for known scam tricks.",
    textBn: "মডেল প্রতিটি ধরনের মেসেজের সম্ভাবনা দেয়, আর নিয়মগুলো চেনা প্রতারণার কৌশল খোঁজে।",
  },
  {
    title: "Read the verdict",
    titleBn: "ফলাফল পড়ুন",
    text: "Safe, Suspicious or Scam, with a risk score, the words that caused it and what to do next.",
    textBn: "নিরাপদ, সন্দেহজনক বা প্রতারণা, সাথে ঝুঁকির মাত্রা, কোন শব্দের কারণে আর এরপর কী করবেন।",
  },
];

export default function HomePage() {
  const example = SAMPLES[0];
  return (
    <div className="flex flex-col gap-16">
      <section className="grid items-center gap-10 pt-6 lg:grid-cols-2">
        <div className="flex flex-col gap-5">
          <p className="text-brand text-sm font-medium">
            <L en="For bKash, Nagad, Rocket and bank SMS" bn="বিকাশ, নগদ, রকেট ও ব্যাংকের এসএমএসের জন্য" />
          </p>
          <h1 className="text-4xl leading-tight font-semibold tracking-tight sm:text-5xl">
            <L
              en="Check a suspicious SMS before you reply, call or pay."
              bn="উত্তর, ফোন বা টাকা পাঠানোর আগে সন্দেহজনক এসএমএস যাচাই করুন।"
            />
          </h1>
          <p className="text-muted max-w-xl text-lg">
            <L
              en="Scam SMS Shield reads a message in Bangla, English or Banglish and tells you whether it looks safe, suspicious or like a scam, and exactly why."
              bn="স্ক্যাম এসএমএস শিল্ড বাংলা, ইংরেজি বা বাংলিশে লেখা মেসেজ পড়ে জানায় সেটি নিরাপদ, সন্দেহজনক নাকি প্রতারণা মনে হচ্ছে, আর ঠিক কেন।"
            />
          </p>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link href="/scan">
                <L en="Check a message" bn="মেসেজ যাচাই করুন" /> <ArrowRight />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/learn">
                <L en="How scams work" bn="প্রতারণা যেভাবে হয়" />
              </Link>
            </Button>
          </div>
        </div>
        <Card className="overflow-hidden">
          <CardHeader>
            <CardDescription>
              <L en="Example message" bn="উদাহরণ মেসেজ" />
            </CardDescription>
            <p className="border-border bg-background rounded-lg border p-3 text-sm leading-relaxed">
              {example.text}
            </p>
          </CardHeader>
          <CardContent className="flex flex-col gap-2 text-sm">
            <p className="text-scam font-semibold">
              <L en="Likely a scam · Fake Prize / Lottery" bn="সম্ভবত প্রতারণা · ভুয়া পুরস্কার / লটারি" />
            </p>
            <ul className="text-muted list-disc space-y-1 pl-5">
              <li>
                <L
                  en="Says you won a prize you never entered for."
                  bn="এমন পুরস্কার জেতার কথা বলছে, যাতে আপনি অংশই নেননি।"
                />
              </li>
              <li>
                <L
                  en="Sends you to a website that is not bKash."
                  bn="বিকাশের নয় এমন একটি ওয়েবসাইটে পাঠাচ্ছে।"
                />
              </li>
              <li>
                <L
                  en="The model matches it to known prize scams."
                  bn="মডেল এটিকে চেনা পুরস্কার প্রতারণার সাথে মেলায়।"
                />
              </li>
            </ul>
            <p className="text-muted">
              <L
                en="Do not open the link, share a PIN or OTP, or send money."
                bn="লিংক খুলবেন না, পিন বা ওটিপি দেবেন না, টাকা পাঠাবেন না।"
              />
            </p>
          </CardContent>
        </Card>
      </section>

      <section aria-labelledby="problem">
        <h2 id="problem" className="text-2xl font-semibold">
          <L en="The problem" bn="সমস্যাটি" />
        </h2>
        <p className="text-muted mt-3 max-w-3xl">
          <L
            en="Fake prize, cashback and “account blocked” messages copy the style of real bKash, Nagad, Rocket and bank alerts. They push people to share an OTP or PIN, send a “fee”, return a “wrong transfer” or open a fake link. A real alert and a fake one can look almost the same on a phone screen."
            bn="ভুয়া পুরস্কার, ক্যাশব্যাক আর “একাউন্ট বন্ধ” মেসেজগুলো আসল বিকাশ, নগদ, রকেট ও ব্যাংকের মেসেজের মতো করে লেখা হয়। এগুলো মানুষকে ওটিপি বা পিন দিতে, “ফি” পাঠাতে, “ভুল ট্রান্সফার” ফেরত দিতে বা ভুয়া লিংক খুলতে চাপ দেয়। ফোনের পর্দায় আসল আর নকল মেসেজ প্রায় একই রকম দেখাতে পারে।"
          />
        </p>
      </section>

      <section aria-labelledby="features">
        <h2 id="features" className="text-2xl font-semibold">
          <L en="What it does" bn="এটি যা করে" />
        </h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, titleBn, text, textBn }) => (
            <Card key={title}>
              <CardHeader>
                <Icon className="text-brand size-5" aria-hidden />
                <CardTitle>
                  <L en={title} bn={titleBn} />
                </CardTitle>
              </CardHeader>
              <CardContent className="text-muted text-sm">
                <L en={text} bn={textBn} />
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section aria-labelledby="how">
        <h2 id="how" className="text-2xl font-semibold">
          <L en="How it works" bn="যেভাবে কাজ করে" />
        </h2>
        <ol className="mt-5 grid gap-4 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <li key={step.title} className="border-border bg-panel rounded-xl border p-5">
              <span className="text-brand font-mono text-sm">0{index + 1}</span>
              <p className="mt-2 font-semibold">
                <L en={step.title} bn={step.titleBn} />
              </p>
              <p className="text-muted mt-1 text-sm">
                <L en={step.text} bn={step.textBn} />
              </p>
            </li>
          ))}
        </ol>
      </section>

      <section className="border-border bg-panel rounded-xl border p-6 text-center">
        <h2 className="text-xl font-semibold">
          <L en="Got a message you are not sure about?" bn="কোনো মেসেজ নিয়ে নিশ্চিত নন?" />
        </h2>
        <p className="text-muted mt-2 text-sm">
          <L
            en="Eight sample messages are ready to try on the scanner."
            bn="স্ক্যানারে চেষ্টা করার জন্য আটটি নমুনা মেসেজ তৈরি আছে।"
          />
        </p>
        <Button asChild className="mt-4">
          <Link href="/scan">
            <L en="Open the scanner" bn="স্ক্যানার খুলুন" /> <ArrowRight />
          </Link>
        </Button>
      </section>
    </div>
  );
}
