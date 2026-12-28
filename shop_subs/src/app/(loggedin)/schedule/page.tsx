import { format, parseISO } from "date-fns";
import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingLine } from "@/components/loading-line";
import EstimateForm from "../ui/estimate-form";
import ScheduleDay, { isDayParam } from "./schedule-day";
import TodayRedirect from "./today-redirect";
import WeekOverview from "./week-overview";

export const metadata: Metadata = { title: "Schedule" };

export default async function SchedulePage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string | string[] }>;
}) {
  const { date } = await searchParams;
  if (!isDayParam(date)) {
    return <TodayRedirect />;
  }

  return (
    <section className='space-y-4 lg:space-y-6'>
      <header className='flex flex-wrap items-end justify-between gap-3'>
        <div className='space-y-1'>
          <h1 className='text-2xl font-semibold'>Schedule</h1>
          <p className='text-sm text-muted-foreground max-sm:hidden'>
            {format(parseISO(date), "EEEE, MMMM d, yyyy")}: the week ahead, the
            day&apos;s work by employee, and the day&apos;s totals.
          </p>
        </div>
        {/* Keyed by day so a new estimate starts on the day being viewed. */}
        <EstimateForm
          key={date}
          estimate={null}
          car_id={null}
          defaultDate={date}
        />
      </header>
      {/* Separate Suspense boundaries so each part shows as soon as it loads. */}
      <Suspense fallback={<LoadingLine label='Loading the week' />}>
        <WeekOverview date={date} />
      </Suspense>
      <Suspense fallback={<LoadingLine label='Loading schedule' />}>
        <ScheduleDay date={date} />
      </Suspense>
    </section>
  );
}
