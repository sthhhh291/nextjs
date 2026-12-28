import { LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";

// "Loading schedule…" with a spinner, for a page or part that isn't ready.
export function LoadingLine({
  label,
  className,
}: {
  label: string;
  className?: string;
}) {
  return (
    <p
      role='status'
      className={cn(
        "flex items-center gap-2 text-sm text-muted-foreground",
        className,
      )}>
      <LoaderCircle aria-hidden='true' className='size-4 animate-spin' />
      {label}…
    </p>
  );
}
