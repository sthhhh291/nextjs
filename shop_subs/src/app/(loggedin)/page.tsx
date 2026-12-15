import { Suspense } from "react";
import CustomerSearch from "@/app/(loggedin)/ui/customer-search";
import CarSearch from "@/app/(loggedin)/ui/car-search";
import EstimateForm from "@/app/(loggedin)/ui/estimate-form";
import ScheduleDay, { isDayParam } from "./schedule/schedule-day";
import TodayRedirect from "./schedule/today-redirect";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ date?: string | string[] }>;
}) {
  const { date } = await searchParams;

  return (
    <section className='space-y-6'>
      <header className='space-y-1'>
        <h1 className='text-2xl font-semibold'>Shop Desk</h1>
        <p className='text-sm text-muted-foreground'>
          Check the schedule, or find a customer or vehicle to get started.
        </p>
      </header>
      <section aria-labelledby='home-schedule' className='space-y-4'>
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <h2 id='home-schedule' className='text-lg font-semibold'>
            Schedule
          </h2>
          {isDayParam(date) && (
            // Keyed by day so a new estimate starts on the day being viewed.
            <EstimateForm
              key={date}
              estimate={null}
              car_id={null}
              defaultDate={date}
            />
          )}
        </div>
        {isDayParam(date) ?
          // Suspense lets the searches below show while the day loads.
          <Suspense
            fallback={
              <p className='text-sm text-muted-foreground'>
                Loading schedule...
              </p>
            }>
            <ScheduleDay date={date} basePath='/' />
          </Suspense>
        : <TodayRedirect basePath='/' />}
      </section>
      <div className='grid min-w-0 gap-6 lg:grid-cols-2'>
        <CustomerSearch />
        <CarSearch />
      </div>
    </section>
  );
}
