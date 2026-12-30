import { Phone } from "lucide-react";

export const HELPLINES = [
  { name: "bKash", number: "16247" },
  { name: "Nagad", number: "16167" },
  { name: "Rocket", number: "16216" },
  { name: "Bangladesh Bank", number: "16236" },
  { name: "National Emergency", number: "999" },
];

export function Helplines({ items = HELPLINES }: { items?: { name: string; number: string }[] }) {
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
              <span className="text-muted block truncate text-xs">{line.name}</span>
              <span className="font-mono font-semibold">{line.number}</span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
