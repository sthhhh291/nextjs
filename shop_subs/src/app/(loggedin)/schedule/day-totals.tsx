import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn, formatCurrency } from "@/lib/utils";
import type { Totals } from "@/types";

const fields = [
  ["labor_total", "Labor"],
  ["parts_total", "Parts"],
  ["oil_total", "Oil and fluids"],
  ["sub_total", "Subtotal"],
  ["shop_fees", "Shop fees"],
  ["tax", "Tax"],
  ["margin", "Margin"],
  ["grand_total", "Total"],
] as const;

type Field = (typeof fields)[number][0];

// Adds each field in whole cents so the sums match the per-estimate amounts.
function sumTotals(list: Totals[]) {
  const cents = (value: unknown) => Math.round((Number(value) || 0) * 100);
  return Object.fromEntries(
    fields.map(([key]) => [
      key,
      list.reduce((sum, totals) => sum + cents(totals[key]), 0) / 100,
    ]),
  ) as Record<Field, number>;
}

// The day's money: a breakdown of its repair orders, plus what's still only
// quoted (estimates), which isn't counted in the repair order totals.
export default function DayTotals({
  repairOrders,
  estimates,
  missing,
}: {
  /** Totals of the day's repair orders that loaded. */
  repairOrders: Totals[];
  /** Totals of the day's estimates (quotes) that loaded. */
  estimates: Totals[];
  /** How many of the day's repair orders had no totals. */
  missing: number;
}) {
  const sums = sumTotals(repairOrders);
  const quoted = sumTotals(estimates).grand_total;

  return (
    <Card className='min-w-0'>
      <CardHeader className='border-b'>
        <CardTitle>Day totals</CardTitle>
        <CardDescription className='flex flex-wrap gap-x-3 gap-y-1'>
          <span>
            {repairOrders.length === 1 ?
              "1 repair order"
            : `${repairOrders.length} repair orders`}
          </span>
          {estimates.length > 0 && (
            <span>
              {formatCurrency(quoted)} more in{" "}
              {estimates.length === 1 ? "1 estimate" : `${estimates.length} estimates`}{" "}
              not counted
            </span>
          )}
          {missing > 0 && (
            <span className='text-destructive'>
              {missing === 1 ?
                "1 repair order's total couldn't be loaded"
              : `${missing} repair orders' totals couldn't be loaded`}
            </span>
          )}
        </CardDescription>
      </CardHeader>
      <CardContent className='pt-4'>
        <dl className='grid grid-cols-2 gap-3 sm:grid-cols-4'>
          {fields.map(([key, label]) => {
            const isTotal = key === "grand_total";
            return (
              <div
                key={key}
                className={cn(
                  "rounded-lg border p-3",
                  isTotal && "border-primary bg-primary text-primary-foreground",
                )}>
                <dt
                  className={cn(
                    "text-xs",
                    isTotal ? "text-primary-foreground/80" : "text-muted-foreground",
                  )}>
                  {label}
                </dt>
                <dd
                  className={cn(
                    "font-semibold tabular-nums",
                    isTotal ? "text-xl" : "text-lg",
                  )}>
                  {formatCurrency(sums[key])}
                </dd>
              </div>
            );
          })}
        </dl>
      </CardContent>
    </Card>
  );
}
