import { LoadingLine } from "@/components/loading-line";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

// A placeholder for text that hasn't loaded yet.
export function Bar({ className }: { className?: string }) {
  return (
    <div
      aria-hidden='true'
      className={cn("h-4 animate-pulse rounded-md bg-muted", className)}
    />
  );
}

// A card that hasn't loaded yet, for a part of a page inside Suspense.
export function CardLoading({ title }: { title: string }) {
  return (
    <Card aria-busy='true'>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className='grid gap-3'>
        <LoadingLine label='Loading' />
        <Bar className='w-3/4' />
        <Bar className='w-1/2' />
      </CardContent>
    </Card>
  );
}

// Loading screen for the customer, vehicle and estimate pages: a title, a main
// card and side cards, in the same places as on the finished page.
export default function DetailPageLoading({
  label,
  mainTitle,
  sideTitles,
}: {
  /** What is loading, e.g. "Loading vehicle". */
  label: string;
  /** Heading of the main card, if it's the same for every record. */
  mainTitle?: string;
  sideTitles: string[];
}) {
  return (
    <section className='space-y-6' aria-busy='true'>
      <header className='space-y-2'>
        <Bar className='h-8 w-64 max-w-full' />
        <LoadingLine label={label} />
      </header>
      <div className='grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-6'>
        <Card>
          <CardHeader>
            <CardTitle>{mainTitle ?? <Bar className='w-40' />}</CardTitle>
          </CardHeader>
          <CardContent className='grid gap-3'>
            <Bar />
            <Bar className='w-5/6' />
            <Bar className='w-2/3' />
          </CardContent>
        </Card>
        <div className='grid gap-4'>
          {sideTitles.map((title) => (
            <Card key={title}>
              <CardHeader>
                <CardTitle>{title}</CardTitle>
              </CardHeader>
              <CardContent className='grid gap-3'>
                <Bar className='w-3/4' />
                <Bar className='w-1/2' />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
