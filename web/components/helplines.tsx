import { Phone } from "lucide-react";

import { L } from "@/components/l";

export interface HelplineItem {
  name: string;
  name_bn: string;
  number: string;
}

export const HELPLINES: HelplineItem[] = [
  { name: "bKash", name_bn: "বিকাশ", number: "16247" },
  { name: "Nagad", name_bn: "নগদ", number: "16167" },
  { name: "Rocket", name_bn: "রকেট", number: "16216" },
  { name: "Bangladesh Bank", name_bn: "বাংলাদেশ ব্যাংক", number: "16236" },
  { name: "National Emergency", name_bn: "জাতীয় জরুরি সেবা", number: "999" },
];

export function Helplines({ items = HELPLINES }: { items?: HelplineItem[] }) {
  return (
    <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {items.map((line) => (
        <li key={line.number}>
          <a
            href={`tel:${line.number}`}
            className="border-border bg-panel-2 hover:border-brand flex items-center gap-2 rounded-lg border px-3 py-2 text-sm"
          >
            <Phone className="text-brand size-4" aria-hidden />
            <span className="min-w-0">
              <span className="text-muted block truncate text-xs">
                <L en={line.name} bn={line.name_bn} />
              </span>
              <span className="font-mono font-semibold">{line.number}</span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
