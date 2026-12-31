import { L } from "@/components/l";
import { cn } from "@/lib/utils";

// Small accessible charts made of plain elements. Each bar shows its value on
// hover or focus, and every chart has a table view for screen readers and for
// anyone who prefers numbers.

export interface BarDatum {
  label: string;
  value: number;
}

export function BarList({
  data,
  caption,
  unit = "scans",
}: {
  data: BarDatum[];
  caption: string;
  unit?: string;
}) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <figure>
      <ul
        className="flex flex-col gap-2.5"
        role="img"
        aria-label={`${caption}: ${data.map((d) => `${d.label} ${d.value}`).join(", ")}`}
      >
        {data.map((d) => (
          <li
            key={d.label}
            aria-hidden
            className="grid grid-cols-[minmax(0,9rem)_1fr_2.5rem] items-center gap-3 text-sm"
          >
            <span className="text-muted truncate" title={d.label}>
              {d.label}
            </span>
            <span className="bg-panel-2 h-2.5 rounded-r-[4px]">
              <span
                className="bg-brand block h-full rounded-r-[4px] transition-[width] duration-500"
                style={{ width: `${(d.value / max) * 100}%` }}
              />
            </span>
            <span className="text-right font-mono text-xs">{d.value}</span>
          </li>
        ))}
      </ul>
      <DataTable caption={caption} head={["", unit]} rows={data.map((d) => [d.label, String(d.value)])} />
    </figure>
  );
}

export interface Column {
  label: string;
  title: string;
  parts: { value: number; tone: "brand" | "muted" }[];
}

const TONE = { brand: "bg-brand", muted: "bg-muted/40" } as const;

export function ColumnChart({
  columns,
  caption,
  head,
  rows,
  height = 140,
  marks,
}: {
  columns: Column[];
  caption: string;
  head: string[];
  rows: string[][];
  height?: number;
  marks?: { at: number; label: string }[];
}) {
  const max = Math.max(1, ...columns.map((c) => c.parts.reduce((sum, p) => sum + p.value, 0)));
  return (
    <figure>
      <div
        className="relative"
        role="img"
        aria-label={`${caption}: ${rows.map((r) => r.join(" ")).join(", ")}`}
      >
        <div className="flex items-end gap-1" style={{ height }}>
          {columns.map((column) => {
            const total = column.parts.reduce((sum, p) => sum + p.value, 0);
            return (
              <div key={column.label} className="group relative flex h-full flex-1 flex-col justify-end">
                <div
                  className="flex flex-col-reverse gap-[2px]"
                  style={{ height: `${(total / max) * 100}%` }}
                >
                  {column.parts.map((part, index) =>
                    part.value > 0 ? (
                      <span
                        key={index}
                        className={cn(
                          TONE[part.tone],
                          index === column.parts.length - 1 && "rounded-t-[4px]",
                        )}
                        style={{ flexGrow: part.value }}
                      />
                    ) : null,
                  )}
                </div>
                <span className="border-border bg-panel pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 rounded-md border px-2 py-1 text-xs whitespace-nowrap shadow-lg group-hover:block">
                  {column.title}
                </span>
                <span className="group-hover:bg-foreground/5 absolute inset-0" />
              </div>
            );
          })}
        </div>
        {marks?.map((mark) => (
          <span
            key={mark.label}
            className="border-border absolute top-0 bottom-0 border-l border-dashed"
            style={{ left: `${mark.at}%` }}
          >
            <span className="text-muted absolute -top-5 -translate-x-1/2 text-[11px] whitespace-nowrap">
              {mark.label}
            </span>
          </span>
        ))}
        <div className="border-border mt-1.5 flex gap-1 border-t pt-1.5">
          {columns.map((column, index) => (
            <span key={column.label} className="text-muted flex-1 text-center text-[11px]">
              {columns.length > 10 && index % 2 === 1 ? "" : column.label}
            </span>
          ))}
        </div>
      </div>
      <DataTable caption={caption} head={head} rows={rows} />
    </figure>
  );
}

function DataTable({ caption, head, rows }: { caption: string; head: string[]; rows: string[][] }) {
  return (
    <details className="mt-3 text-xs">
      <summary className="text-muted hover:text-foreground cursor-pointer">
        <L en="Show as table" bn="টেবিল হিসেবে দেখুন" />
      </summary>
      <table className="mt-2 w-full border-collapse text-left">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-border text-muted border-b">
            {head.map((cell, index) => (
              <th key={index} scope="col" className="py-1 pr-3 font-medium">
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row[0]} className="border-border/60 border-b">
              {row.map((cell, index) =>
                index === 0 ? (
                  <th key={index} scope="row" className="py-1 pr-3 font-normal">
                    {cell}
                  </th>
                ) : (
                  <td key={index} className="py-1 pr-3 font-mono">
                    {cell}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}
