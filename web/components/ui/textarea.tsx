import * as React from "react";

import { cn } from "@/lib/utils";

export function Textarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        "border-border bg-background placeholder:text-muted focus-visible:border-brand focus-visible:ring-brand/40 w-full resize-y rounded-lg border px-3.5 py-3 text-[15px] leading-relaxed focus-visible:ring-2 focus-visible:outline-none",
        className,
      )}
      {...props}
    />
  );
}
