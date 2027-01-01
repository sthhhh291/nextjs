import { JobTypeBadge } from "@/components/job-type-badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatCurrency, formatDate, parseDay } from "@/lib/utils";
import { vehicleTitle } from "@/lib/vehicle";
import type { Car, CarTotals, CustomerEstimate } from "@/types";
import Link from "next/link";

const rowClass =
  "-mx-2 flex items-center justify-between gap-3 rounded-lg px-2 py-2 hover:bg-hover";

// A customer's newest estimates and repair orders, across all their vehicles.
export function RecentWork({
  estimates,
  cars,
}: {
  /** Newest first; null when they couldn't be loaded. */
  estimates: CustomerEstimate[] | null;
  cars: Car[];
}) {
  const carById = new Map(cars.map((car) => [car.id, car]));
  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent work</CardTitle>
      </CardHeader>
      <CardContent>
        {!estimates ?
          <p className='text-muted-foreground'>
            Couldn&apos;t load the recent work.
          </p>
        : estimates.length === 0 ?
          <p className='text-muted-foreground'>No estimates yet.</p>
        : <ul className='divide-y'>
            {estimates.map((estimate) => {
              const car = carById.get(estimate.car_id);
              return (
                <li key={estimate.id}>
                  <Link href={`/estimates/${estimate.id}`} className={rowClass}>
                    <span className='grid min-w-0 gap-1'>
                      <span className='truncate font-medium'>
                        {(car && vehicleTitle(car)) || estimate.car}
                      </span>
                      <span className='flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground'>
                        <JobTypeBadge type={estimate.estimate_type} />
                        {formatDate(parseDay(estimate.date))} · #{estimate.id}
                      </span>
                    </span>
                    <span className='font-medium tabular-nums'>
                      {formatCurrency(estimate.grand_total)}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        }
      </CardContent>
    </Card>
  );
}

// What each of a customer's vehicles came to since `begin`, highest first.
// Only repair orders count: an estimate may never have become work.
export function YearTotals({
  totals,
  cars,
  begin,
}: {
  /** Null when they couldn't be loaded. */
  totals: CarTotals[] | null;
  cars: Car[];
  begin: string;
}) {
  const carById = new Map(cars.map((car) => [car.id, car]));
  const rows = (totals ?? [])
    .filter((row) => row.estimate_type === "repair_order")
    .sort((a, b) => b.grand_total - a.grand_total || a.car_id - b.car_id);
  // Added up as shown, in whole cents.
  const cents = rows.reduce(
    (sum, row) => sum + Math.round(row.grand_total * 100),
    0,
  );
  return (
    <Card>
      <CardHeader>
        <CardTitle>Last 12 months by vehicle</CardTitle>
        <CardDescription>
          Repair orders since {formatDate(parseDay(begin))}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {!totals ?
          <p className='text-muted-foreground'>Couldn&apos;t load the totals.</p>
        : rows.length === 0 ?
          <p className='text-muted-foreground'>No repair orders.</p>
        : <>
            {/* A fleet's list scrolls, so its total stays in view. */}
            <ul className='-mx-2 max-h-80 divide-y overflow-y-auto px-2'>
              {rows.map((row) => {
                const car = carById.get(row.car_id);
                return (
                  <li key={row.car_id}>
                    <Link href={`/cars/${row.car_id}`} className={rowClass}>
                      <span className='grid min-w-0'>
                        <span className='truncate font-medium'>
                          {(car && vehicleTitle(car)) || "Vehicle"}
                        </span>
                        <span className='text-xs text-muted-foreground'>
                          {orders(row.count)}
                        </span>
                      </span>
                      <span className='tabular-nums'>
                        {formatCurrency(row.grand_total)}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
            <p className='flex items-baseline justify-between gap-3 border-t pt-3 font-medium'>
              <span>
                Total{" "}
                <span className='text-xs font-normal text-muted-foreground'>
                  {orders(rows.reduce((sum, row) => sum + row.count, 0))}
                </span>
              </span>
              <span className='tabular-nums'>{formatCurrency(cents / 100)}</span>
            </p>
          </>
        }
      </CardContent>
    </Card>
  );
}

const orders = (count: number) =>
  count === 1 ? "1 repair order" : `${count} repair orders`;
