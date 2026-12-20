import { Wrench } from "lucide-react";

import { cn } from "@/lib/utils";

export function Logo({ className, inverted = false }: { className?: string; inverted?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-gradient-primary text-primary-foreground shadow-glow">
        <Wrench className="size-4" aria-hidden="true" />
      </span>
      <span
        className={cn(
          "font-display text-lg font-extrabold tracking-tight",
          inverted ? "text-ink-foreground" : "text-foreground",
        )}
      >
        Bengkel<span className="text-primary">Ku</span>
      </span>
    </span>
  );
}
