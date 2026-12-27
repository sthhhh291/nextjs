import { estimateTypeLabel } from "@/lib/estimate";
import { cn } from "@/lib/utils";

// Whether a job is a repair order (work to do) or still an estimate (a quote).
// The dashed outline sets estimates apart without relying on color.
export function JobTypeBadge({ type }: { type: string }) {
  return (
    <span
      className={cn(
        "inline-flex w-fit shrink-0 items-center rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap",
        type === "repair_order" ?
          "border-transparent bg-repair-order text-repair-order-foreground"
        : "border-dashed border-estimate-foreground/60 bg-estimate text-estimate-foreground",
      )}>
      {estimateTypeLabel(type)}
    </span>
  );
}
