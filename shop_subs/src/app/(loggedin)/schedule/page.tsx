import { addDays, format, isValid, parseISO } from "date-fns";
import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { getCarById } from "@/actions/car";
import { getCustomerById } from "@/actions/customer";
import { getEmployees } from "@/actions/employees";
import { getEstimatesByDateRange } from "@/actions/estimate";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { Car, Customer, Employee, Estimate } from "@/types";
import EstimateForm from "../ui/estimate-form";
import DayPicker from "./day-picker";
import TodayRedirect from "./today-redirect";
import DayCapacity from "./capacity";
import { CAPACITY_COOKIE, capacityFor, parseCapacity } from "@/lib/capacity";
import { cookies } from "next/headers";

const estimateTypeLabels: Record<string, string> = {
  estimate: "Estimate",
  repair_order: "Repair order",
};

function isDayParam(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    isValid(parseISO(value))
  );
}

type ScheduleRow = {
  estimate: Estimate;
  car: Car | null;
  customer: Customer | null;
};

async function loadRow(estimate: Estimate): Promise<ScheduleRow> {
  // A missing car or customer shouldn't hide the rest of the day.
  const car: Car | null = await getCarById(estimate.car_id).catch(() => null);
  const customer: Customer | null =
    car ? await getCustomerById(car.customer_id).catch(() => null) : null;
  return { estimate, car, customer };
}

export default async function SchedulePage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string | string[] }>;
}) {
  const { date } = await searchParams;
  if (!isDayParam(date)) {
    return <TodayRedirect />;
  }

  // The API stores dates as timestamps (local midnight, e.g.
  // "2025-12-08T06:00:00.000Z") and compares end_date as midnight UTC, so a
  // one-day range would miss everything. Ask for this day through the next,
  // then keep only estimates dated on this day.
  const nextDay = format(addDays(parseISO(date), 1), "yyyy-MM-dd");
  const [estimates, employees] = await Promise.all([
    getEstimatesByDateRange(date, nextDay),
    getEmployees().catch((): Employee[] => []),
  ]);
  const rows = await Promise.all(
    estimates
      .filter((estimate) => estimate.date.slice(0, 10) === date)
      .sort((a, b) => a.id - b.id)
      .map(loadRow),
  );
  // Booked hours for the day, to compare against the shop's capacity.
  const bookedHours = rows.reduce(
    (sum, { estimate }) => sum + (Number(estimate.hours) || 0),
    0,
  );
  const capacitySettings = parseCapacity(
    (await cookies()).get(CAPACITY_COOKIE)?.value,
  );
  const capacity = capacityFor(capacitySettings, date);
  const employeeNames = new Map<number, string>(
    employees.map((employee: Employee) => [
      employee.id,
      `${employee.first_name} ${employee.last_name}`,
    ]),
  );

  return (
    <section className='space-y-6'>
      <header className='flex flex-wrap items-end justify-between gap-3'>
        <div className='space-y-1'>
          <h1 className='text-2xl font-semibold'>Schedule</h1>
          <p className='text-sm text-muted-foreground'>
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
      <div className='grid min-w-0 gap-6 lg:grid-cols-[auto_minmax(0,1fr)]'>
        <Card className='h-fit'>
          <CardContent>
            <DayPicker date={date} />
          </CardContent>
        </Card>
        <Card className='min-w-0'>
          <CardHeader className='border-b'>
            <CardTitle>{format(parseISO(date), "EEEE, MMMM d, yyyy")}</CardTitle>
            <CardDescription>
              {rows.length === 1 ? "1 estimate" : `${rows.length} estimates`}
            </CardDescription>
            <CardAction>
              <DayCapacity
                day={date}
                booked={bookedHours}
                capacity={capacity.hours}
                isOverride={capacity.isOverride}
                defaultCapacity={capacitySettings.default}
              />
            </CardAction>
          </CardHeader>
          <CardContent className='pt-5'>
            {rows.length === 0 ?
              <p className='text-sm text-muted-foreground'>
                Nothing booked for this day.
              </p>
            : <ul className='grid gap-2'>
                {rows.map(({ estimate, car, customer }) => (
                  <li key={estimate.id}>
                    <Button
                      variant='outline'
                      className='h-auto w-full justify-between gap-4 py-2.5 text-left'
                      nativeButton={false}
                      render={<Link href={`/estimates/${estimate.id}`} />}>
                      <span className='grid min-w-0 gap-0.5'>
                        <span className='truncate font-medium'>
                          {car ?
                            `${car.year} ${car.make} ${car.car_model}`
                          : `Vehicle #${estimate.car_id}`}
                        </span>
                        <span className='truncate text-xs font-normal text-muted-foreground'>
                          {customer ?
                            `${customer.first_name} ${customer.last_name}`
                          : "Unknown customer"}
                          {" · "}
                          {employeeNames.get(estimate.employee_id) ??
                            "Unassigned"}
                        </span>
                      </span>
                      <span className='flex shrink-0 items-center gap-3 text-xs font-normal text-muted-foreground'>
                        <span>
                          {estimateTypeLabels[estimate.estimate_type] ??
                            estimate.estimate_type}
                        </span>
                        <span>{estimate.hours} h</span>
                        <span className='text-foreground'>#{estimate.id}</span>
                        <ChevronRight aria-hidden='true' />
                      </span>
                    </Button>
                  </li>
                ))}
              </ul>
            }
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
