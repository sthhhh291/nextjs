import { addDays, format, isValid, parseISO } from "date-fns";
import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { getCarById } from "@/actions/car";
import { getCustomerById } from "@/actions/customer";
import { getEmployees } from "@/actions/employees";
import { getEstimatesByDateRange, getTotalsById } from "@/actions/estimate";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { Car, Customer, Employee, Estimate, Totals } from "@/types";
import { cn, formatCurrency } from "@/lib/utils";
import { JobTypeBadge } from "@/components/job-type-badge";
import { ADMIN_COOKIE, isAdminCookieValid } from "@/lib/admin-cookie";
import { getNormalCapacity } from "@/actions/capacity";
import { getWeekCapacity } from "@/lib/week-capacity";
import { cookies } from "next/headers";
import DayCapacity from "./capacity";
import CapacityForm from "./capacity-form";
import { vehicleTitle } from "@/lib/vehicle";
import DayPicker from "./day-picker";
import Workload, { type EmployeeLoad } from "./workload";
import DayTotals from "./day-totals";
import EstimateForm from "../ui/estimate-form";

export function isDayParam(value: unknown): value is string {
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
  /** The estimate's grand total, or null when it couldn't be loaded. */
  total: number | null;
  totals: Totals | null;
};

async function loadRow(estimate: Estimate): Promise<ScheduleRow> {
  // A missing car, customer or totals shouldn't hide the rest of the day.
  const [car, totals] = await Promise.all([
    getCarById(estimate.car_id).catch((): Car | null => null),
    getTotalsById(estimate.id).catch((): Totals | null => null),
  ]);
  const customer: Customer | null =
    car ? await getCustomerById(car.customer_id).catch(() => null) : null;
  const total = Number(totals?.grand_total);
  return {
    estimate,
    car,
    customer,
    // Rounded to the cent so the day total matches the rows as shown.
    total: totals && Number.isFinite(total) ? Math.round(total * 100) / 100 : null,
    totals,
  };
}

// The day picker, the jobs booked on `date`, each employee's workload and the
// day's money breakdown.
export default async function ScheduleDay({ date }: { date: string }) {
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
  // The day's grand total counts repair orders only, not estimates (quotes).
  const repairOrders = rows.filter(
    ({ estimate }) => estimate.estimate_type === "repair_order",
  );
  const dayTotal =
    repairOrders.reduce(
      (sum, { total }) => sum + Math.round((total ?? 0) * 100),
      0,
    ) / 100;
  const missingTotals = repairOrders.filter(
    ({ total }) => total === null,
  ).length;
  const cookieStore = await cookies();
  const isAdmin = isAdminCookieValid(
    cookieStore.get("access_token")?.value,
    cookieStore.get(ADMIN_COOKIE)?.value,
  );
  const [capacityOn, normalHours] = await Promise.all([
    getWeekCapacity(date),
    // Only the form for changing the hours shows these.
    isAdmin ? getNormalCapacity().catch(() => null) : null,
  ]);
  const capacity = capacityOn(date);
  const employeeNames = new Map<number, string>(
    employees.map((employee: Employee) => [
      employee.id,
      `${employee.first_name} ${employee.last_name}`,
    ]),
  );

  // Per-employee load for the day. Every employee is listed, so anyone with
  // nothing booked shows up as free; estimates with no known employee are
  // grouped as "Unassigned".
  const loads = new Map<number | null, EmployeeLoad>(
    employees.map((employee: Employee) => [
      employee.id,
      {
        id: employee.id,
        name: employeeNames.get(employee.id) ?? `Employee #${employee.id}`,
        jobs: 0,
        hours: 0,
        repairOrderTotal: 0,
      },
    ]),
  );
  for (const { estimate, total } of rows) {
    const key = employeeNames.has(estimate.employee_id) ?
        estimate.employee_id
      : null;
    const load = loads.get(key) ?? {
      id: null,
      name: "Unassigned",
      jobs: 0,
      hours: 0,
      repairOrderTotal: 0,
    };
    load.jobs += 1;
    load.hours += Number(estimate.hours) || 0;
    if (estimate.estimate_type === "repair_order") {
      load.repairOrderTotal =
        (Math.round(load.repairOrderTotal * 100) +
          Math.round((total ?? 0) * 100)) /
        100;
    }
    loads.set(key, load);
  }
  // Busiest first; people with nothing booked last, in name order.
  const workload = [...loads.values()].sort(
    (a, b) =>
      b.hours - a.hours || b.jobs - a.jobs || a.name.localeCompare(b.name),
  );

  const loaded = (list: ScheduleRow[]) =>
    list.flatMap(({ totals }) => (totals ? [totals] : []));
  const estimatesOnly = rows.filter(
    ({ estimate }) => estimate.estimate_type !== "repair_order",
  );

  return (
    <>
      <div className='grid min-w-0 gap-4 lg:gap-6 lg:grid-cols-[auto_minmax(0,1fr)]'>
        {/* On smaller screens the side column dissolves into the page's grid,
            so the jobs come right after the day picker and workload goes last. */}
        <div className='contents lg:grid lg:h-fit lg:gap-6'>
          <Card className='h-fit min-w-0 max-lg:rounded-none max-lg:bg-transparent max-lg:py-px max-lg:ring-0'>
            <CardContent className='max-lg:px-px'>
              <DayPicker date={date} />
            </CardContent>
          </Card>
          <div className='min-w-0 max-lg:order-last'>
            <Workload loads={workload} />
          </div>
        </div>
        <Card className='h-fit min-w-0'>
          <CardHeader className='border-b'>
            {/* The day picker right above shows the date on smaller screens. */}
            <CardTitle className='max-lg:sr-only'>
              {format(parseISO(date), "EEEE, MMMM d, yyyy")}
            </CardTitle>
            <CardDescription className='flex flex-wrap gap-x-3 gap-y-1'>
              <span>
                {rows.length === 1 ? "1 job" : `${rows.length} jobs`}
              </span>
              {repairOrders.length > 0 && (
                <span>
                  Repair orders total{" "}
                  <span className='font-semibold text-foreground tabular-nums'>
                    {formatCurrency(dayTotal)}
                  </span>
                  {repairOrders.length > 1 && ` (${repairOrders.length})`}
                </span>
              )}
              {missingTotals > 0 && (
                <span className='text-destructive'>
                  {missingTotals === 1 ?
                    "1 repair order's total couldn't be loaded"
                  : `${missingTotals} repair orders' totals couldn't be loaded`}
                </span>
              )}
            </CardDescription>
            <CardAction>
              <DayCapacity
                booked={bookedHours}
                capacity={capacity}
                edit={
                  isAdmin && (
                    <CapacityForm
                      key={date}
                      day={date}
                      current={capacity}
                      normalHours={normalHours}
                    />
                  )
                }
              />
            </CardAction>
          </CardHeader>
          <CardContent className='lg:pt-5'>
            {rows.length === 0 ?
              <p className='text-sm text-muted-foreground'>
                Nothing booked for this day.
              </p>
            : <ul className='@container grid gap-2'>
                {rows.map(({ estimate, car, customer, total }) => (
                  // The Edit button sits beside the row's link, not inside it:
                  // a button can't be nested in a link.
                  <li key={estimate.id} className='flex items-center gap-2'>
                    {/* Wide rows line up type, hours and price in columns;
                        narrow ones put price beside the vehicle, the names on
                        their own line, then type and hours. */}
                    <Button
                      variant='outline'
                      className='grid h-auto min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 px-3 py-3 text-left whitespace-normal @2xl:grid-cols-[minmax(0,1fr)_7rem_4rem_6.5rem_auto]'
                      nativeButton={false}
                      render={<Link href={`/estimates/${estimate.id}`} />}>
                      <span className='grid min-w-0 gap-0.5 @max-2xl:contents'>
                        <span className='self-start text-base leading-snug font-semibold wrap-break-word'>
                          {car ?
                            vehicleTitle(car)
                          : `Vehicle #${estimate.car_id}`}
                        </span>
                        <span className='text-sm font-normal wrap-break-word text-muted-foreground @max-2xl:col-span-2 @max-2xl:row-start-2'>
                          {[
                            customer ?
                              `${customer.first_name} ${customer.last_name}`
                            : "Unknown customer",
                            employeeNames.get(estimate.employee_id) ??
                              "Unassigned",
                            `#${estimate.id}`,
                          ].join(" · ")}
                        </span>
                        {estimate.private_notes?.trim() && (
                          <span className='line-clamp-2 text-sm font-normal whitespace-pre-wrap @max-2xl:col-span-2 @max-2xl:row-start-3'>
                            {estimate.private_notes}
                          </span>
                        )}
                      </span>
                      <span className='flex @max-2xl:row-start-4'>
                        <JobTypeBadge type={estimate.estimate_type} />
                      </span>
                      <span
                        className={cn(
                          "text-right text-base tabular-nums @max-2xl:row-start-4",
                          Number(estimate.hours) > 0 ?
                            "font-semibold"
                          : "font-normal text-muted-foreground",
                        )}>
                        {Number(estimate.hours) || 0} h
                      </span>
                      <span className='text-right text-base font-semibold tabular-nums @max-2xl:col-start-2 @max-2xl:row-start-1 @max-2xl:self-start'>
                        {total !== null && formatCurrency(total)}
                      </span>
                      <ChevronRight
                        aria-hidden='true'
                        className='text-muted-foreground @max-2xl:hidden'
                      />
                    </Button>
                    <EstimateForm
                      estimate={estimate}
                      car_id={estimate.car_id}
                      employees={employees.length ? employees : undefined}
                      compact
                    />
                  </li>
                ))}
              </ul>
            }
          </CardContent>
        </Card>
      </div>
      <DayTotals
        repairOrders={loaded(repairOrders)}
        estimates={loaded(estimatesOnly)}
        // Estimates with no jobs yet have no totals; only a repair order
        // missing its totals means the figures are short.
        missing={missingTotals}
      />
    </>
  );
}
