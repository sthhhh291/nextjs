import { addDays, format, isToday, parseISO, startOfWeek } from "date-fns";
import Link from "next/link";
import { LinkSpinner } from "@/components/link-spinner";
import { getEstimatesByDateRange } from "@/actions/estimate";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getWeekCapacity } from "@/lib/week-capacity";
import { cn } from "@/lib/utils";

function formatHours(hours: number) {
  return hours.toLocaleString(undefined, { maximumFractionDigits: 2 });
}

// The week (Sunday to Saturday) around `date`: jobs and hours booked each day
// against the shop's capacity, so open days stand out when booking work.
// Each day links to that day's schedule.
export default async function WeekOverview({ date }: { date: string }) {
  const start = startOfWeek(parseISO(date));
  const days = Array.from({ length: 7 }, (_, i) =>
    format(addDays(start, i), "yyyy-MM-dd"),
  );
  // One request for the whole week. As on the day view, the range runs a day
  // past the end because the API compares end_date as midnight UTC.
  const [estimates, capacityOn] = await Promise.all([
    getEstimatesByDateRange(
      days[0],
      format(addDays(start, 7), "yyyy-MM-dd"),
    ).catch(() => null),
    getWeekCapacity(date),
  ]);

  const summary = days.map((day) => {
    const booked = (estimates ?? []).filter(
      (estimate) => estimate.date.slice(0, 10) === day,
    );
    const { hours: capacity, note } = capacityOn(day);
    return {
      day,
      note,
      jobs: booked.length,
      hours: booked.reduce(
        (sum, estimate) => sum + (Number(estimate.hours) || 0),
        0,
      ),
      capacity,
    };
  });
  const weekHours = summary.reduce((sum, day) => sum + day.hours, 0);
  const weekJobs = summary.reduce((sum, day) => sum + day.jobs, 0);
  // Days without a capacity are compared with the week's busiest day instead.
  const busiest = Math.max(0, ...summary.map((day) => day.hours));

  return (
    <Card className='min-w-0'>
      <CardHeader className='border-b'>
        <CardTitle>
          Week of {format(start, "MMMM d")}
        </CardTitle>
        <CardDescription>
          {estimates === null ?
            "Couldn't load this week's bookings."
          : `${weekJobs} ${weekJobs === 1 ? "job" : "jobs"} · ${formatHours(weekHours)} h booked`
          }
        </CardDescription>
      </CardHeader>
      <CardContent className='@container lg:pt-4'>
        <ul className='grid grid-cols-7 gap-1 sm:gap-2'>
          {summary.map(({ day, jobs, hours, capacity, note }) => {
            const selected = day === date;
            const over = capacity !== null && hours > capacity;
            const percent =
              capacity ? Math.min(100, (hours / capacity) * 100)
              : capacity === 0 ? hours > 0 ? 100 : 0
              : busiest ? (hours / busiest) * 100
              : 0;
            const parsed = parseISO(day);
            return (
              <li key={day} className='min-w-0'>
                <Button
                  variant='outline'
                  nativeButton={false}
                  aria-current={selected ? "date" : undefined}
                  className={cn(
                    "h-auto w-full flex-col items-stretch gap-1.5 px-0.5 py-2 text-center font-normal @4xl:px-3 @4xl:text-left",
                    selected && "border-primary ring-1 ring-primary",
                  )}
                  render={
                    <Link href={`/schedule?date=${day}`} scroll={false} />
                  }>
                  {/* Little room: weekday over date, so the whole week
                      fits in one row. */}
                  <span className='grid @4xl:hidden'>
                    <span
                      className={cn(
                        "text-[0.6875rem] text-muted-foreground",
                        isToday(parsed) && "font-semibold text-foreground",
                      )}>
                      {isToday(parsed) ? "Today" : format(parsed, "EEE")}
                    </span>
                    <span className='text-base font-semibold tabular-nums'>
                      {format(parsed, "d")}
                    </span>
                  </span>
                  <span className='hidden items-baseline justify-between gap-2 @4xl:flex'>
                    <span className='font-medium'>{format(parsed, "EEE")}</span>
                    <span
                      className={cn(
                        "text-xs text-muted-foreground",
                        isToday(parsed) && "font-semibold text-foreground",
                      )}>
                      {isToday(parsed) ? "Today" : format(parsed, "MMM d")}
                    </span>
                  </span>
                  <span
                    className={cn(
                      "text-xs tabular-nums @4xl:text-sm",
                      over && "font-semibold text-destructive",
                    )}>
                    {formatHours(hours)}
                    {capacity !== null && (
                      <span className='@max-4xl:hidden'>
                        {" "}
                        / {formatHours(capacity)}
                      </span>
                    )}{" "}
                    h
                  </span>
                  <span
                    className='mx-1 h-1.5 overflow-hidden rounded-full bg-muted @4xl:mx-0'
                    role='presentation'>
                    <span
                      className={cn(
                        "block h-full rounded-full",
                        over ? "bg-destructive" : "bg-primary",
                      )}
                      style={{ width: `${percent}%` }}
                    />
                  </span>
                  <span
                    title={note ?? undefined}
                    className='truncate text-[0.6875rem] text-muted-foreground @4xl:text-xs'>
                    <LinkSpinner>
                      {jobs > 0 ?
                        `${jobs} ${jobs === 1 ? "job" : "jobs"}`
                      : capacity === 0 ?
                        "Closed"
                      : "Open"}
                      {note && (
                        <span className='@max-4xl:hidden'> · {note}</span>
                      )}
                    </LinkSpinner>
                  </span>
                </Button>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
