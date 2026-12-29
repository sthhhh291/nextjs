import { getEstimateWork } from "@/actions/estimate";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { JobTypeBadge } from "@/components/job-type-badge";
import { createLimiter } from "@/lib/limit";
import { formatCurrency, formatDate, parseDay } from "@/lib/utils";
import type { Estimate } from "@/types";
import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

// Describing an estimate takes several API requests, so only the latest ones
// are shown at first, and only a few are loaded at a time.
const FIRST_SHOWN = 10;
const LOADED_AT_ONCE = 5;

type Work = Awaited<ReturnType<typeof getEstimateWork>> | null;

async function Total({ work }: { work: Promise<Work> }) {
  const loaded = await work;
  return loaded?.total != null ? formatCurrency(loaded.total) : null;
}

async function Jobs({ work }: { work: Promise<Work> }) {
  const loaded = await work;
  if (!loaded) {
    return (
      <p className='text-muted-foreground'>
        Couldn&apos;t load the work on this estimate.
      </p>
    );
  }
  const jobs = loaded.jobs.filter(
    (job) => job.work.length + job.parts.length > 0,
  );
  if (jobs.length === 0) {
    return <p className='text-muted-foreground'>No work listed</p>;
  }
  return (
    <ul className='space-y-1'>
      {jobs.map((job) => (
        <li key={job.id} className='wrap-break-word'>
          {job.work.length > 0 && <p>{job.work.join(" · ")}</p>}
          {job.parts.length > 0 && (
            <p className='text-xs text-muted-foreground'>
              Parts: {job.parts.join(" · ")}
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}

// A vehicle's estimates, newest first, each with the work done and its total.
// The list shows at once and the work fills in as it loads.
export default function EstimateHistory({
  carId,
  estimates,
  showAll,
}: {
  carId: number;
  estimates: Estimate[];
  showAll: boolean;
}) {
  const sorted = [...estimates].sort(
    (a, b) => b.date.localeCompare(a.date) || b.id - a.id,
  );
  const shown = showAll ? sorted : sorted.slice(0, FIRST_SHOWN);
  const hiddenCount = sorted.length - shown.length;
  const limit = createLimiter(LOADED_AT_ONCE);

  return (
    <Card>
      <CardHeader>
        <CardTitle>History</CardTitle>
      </CardHeader>
      <CardContent className='grid gap-3'>
        {sorted.length === 0 && (
          <p className='text-muted-foreground'>No estimates yet.</p>
        )}
        <ul className='divide-y'>
          {shown.map((estimate) => {
            // One estimate failing to load shouldn't take the page down.
            const work: Promise<Work> = limit(() =>
              getEstimateWork(estimate.id),
            ).catch((error) => {
              console.error(`Failed to load estimate ${estimate.id}:`, error);
              return null;
            });
            const facts = [
              estimate.mileage > 0 &&
                `${estimate.mileage.toLocaleString("en-US")} mi`,
              estimate.hours > 0 && `${estimate.hours} h`,
              `#${estimate.id}`,
            ].filter(Boolean);
            return (
              <li key={estimate.id}>
                <Link
                  href={`/estimates/${estimate.id}`}
                  className='-mx-2 grid gap-1.5 rounded-lg px-2 py-3 hover:bg-hover'>
                  <div className='flex items-baseline justify-between gap-3'>
                    <span className='flex flex-wrap items-center gap-x-3 gap-y-1 font-medium'>
                      {formatDate(parseDay(estimate.date))}
                      <JobTypeBadge type={estimate.estimate_type} />
                    </span>
                    <span className='font-medium tabular-nums'>
                      <Suspense>
                        <Total work={work} />
                      </Suspense>
                    </span>
                  </div>
                  <p className='text-xs text-muted-foreground'>
                    {facts.join(" · ")}
                  </p>
                  <Suspense
                    fallback={
                      <p className='text-muted-foreground'>Loading work…</p>
                    }>
                    <Jobs work={work} />
                  </Suspense>
                  {estimate.private_notes?.trim() && (
                    <p className='line-clamp-2 text-xs whitespace-pre-wrap text-muted-foreground'>
                      Shop notes: {estimate.private_notes.trim()}
                    </p>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
        {hiddenCount > 0 && (
          <div>
            <Button
              variant='outline'
              nativeButton={false}
              render={
                <Link
                  href={`/cars/${carId}?history=all`}
                  scroll={false}
                  prefetch={false}
                />
              }>
              Show {hiddenCount} older
              <ChevronDown data-icon='inline-end' aria-hidden='true' />
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
