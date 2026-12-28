import { Bar } from "@/components/detail-page-loading";
import { LoadingLine } from "@/components/loading-line";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

// Loading screen for a page with a fixed heading. Give it the page's own
// heading and width, so nothing jumps when the page arrives.
export default function PageLoading({
  title,
  className,
}: {
  title: string;
  className?: string;
}) {
  return (
    <section className={cn("space-y-6", className)} aria-busy='true'>
      <header className='space-y-1'>
        <h1 className='text-2xl font-semibold'>{title}</h1>
        <LoadingLine label='Loading' />
      </header>
      <Card>
        <CardContent className='grid gap-3'>
          <Bar />
          <Bar className='w-5/6' />
          <Bar className='w-2/3' />
        </CardContent>
      </Card>
    </section>
  );
}
