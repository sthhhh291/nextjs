import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingLine } from "@/components/loading-line";
import EstimateForm from "../ui/estimate-form";
import ScheduleDay, { isDayParam } from "./schedule-day";
import TodayRedirect from "./today-redirect";

export const metadata: Metadata = { title: "Schedule" };

export default async function SchedulePage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string | string[] }>;
}) {
  const { date } = await searchParams;
  if (!isDayParam(date)) {
    return <TodayRedirect basePath='/schedule' />;
  }

  return (
    <section className='space-y-4 lg:space-y-6'>
      <header className='flex flex-wrap items-end justify-between gap-3'>
        <div className='space-y-1'>
          <h1 className='text-2xl font-semibold'>Schedule</h1>
          <p className='text-sm text-muted-foreground max-sm:hidden'>
            See the estimates booked for any day, and book new ones.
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
      <Suspense fallback={<LoadingLine label='Loading schedule' />}>
        <ScheduleDay date={date} basePath='/schedule' />
      </Suspense>
    </section>
  );
}
