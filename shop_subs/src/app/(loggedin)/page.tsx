import type { Metadata } from "next";
import { Suspense } from "react";
import { format, parseISO } from "date-fns";
import EstimateForm from "@/app/(loggedin)/ui/estimate-form";
import ScheduleDay, { isDayParam } from "./schedule/schedule-day";
import TodayRedirect from "./schedule/today-redirect";
import WeekOverview from "./schedule/week-overview";

export const metadata: Metadata = { title: "Dashboard" };

function Loading({ label }: { label: string }) {
  return <p className='text-sm text-muted-foreground'>{label}</p>;
}

// Dashboard: the week at a glance, the selected day's schedule with each
// employee's workload, and the day's totals. (Customer and vehicle search
// live on the Customers and Cars pages.)
export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ date?: string | string[] }>;
}) {
  const { date } = await searchParams;
  if (!isDayParam(date)) {
    return <TodayRedirect basePath='/' />;
  }

  return (
    <section className='space-y-4 lg:space-y-6'>
      <header className='flex flex-wrap items-end justify-between gap-3'>
        <div className='space-y-1'>
          <h1 className='text-2xl font-semibold'>Dashboard</h1>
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
      <Suspense fallback={<Loading label='Loading the week...' />}>
        <WeekOverview date={date} basePath='/' />
      </Suspense>
      <Suspense fallback={<Loading label='Loading schedule...' />}>
        <ScheduleDay date={date} basePath='/' showTotals />
      </Suspense>
    </section>
  );
}
