import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

// Shown by the not-found.tsx files, with a way back to somewhere useful.
export function NotFoundMessage({
  title,
  children,
  href,
  linkText,
}: {
  title: string;
  children: string;
  href: string;
  linkText: string;
}) {
  return (
    <div className='mx-auto grid w-full max-w-lg justify-items-center gap-4 rounded-xl border border-dashed px-4 py-10 text-center'>
      <h1 className='text-lg font-semibold'>{title}</h1>
      <p className='text-sm text-muted-foreground'>{children}</p>
      <Button nativeButton={false} render={<Link href={href} />}>
        {linkText}
        <ChevronRight data-icon='inline-end' aria-hidden='true' />
      </Button>
    </div>
  );
}
