import type { Metadata } from "next";
import { format, parseISO } from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { LinkSpinner } from "@/components/link-spinner";
import { getIncome } from "@/actions/income";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  isMonthParam,
  paymentKey,
  paymentLabel,
  paymentTypes,
  shiftMonth,
  shopToday,
  sumCash,
} from "@/lib/income";
import { cn, formatCurrency, parseDay } from "@/lib/utils";
import type { Income } from "@/types";
import EntryMenu from "./entry-menu";
import IncomeForm from "./income-form";

export const metadata: Metadata = { title: "Income" };

const filters = [
  ["all", "All"],
  ["in", "Money in"],
  ["out", "Money out"],
] as const;

type Filter = (typeof filters)[number][0];

function href(month: string, show: Filter) {
  return `/income?month=${month}${show === "all" ? "" : `&show=${show}`}`;
}

// Cash in and out, one month at a time.
export default async function IncomePage({
  searchParams,
}: {
  searchParams: Promise<{
    month?: string | string[];
    show?: string | string[];
  }>;
}) {
  const params = await searchParams;
  const today = shopToday();
  const thisMonth = today.slice(0, 7);
  const month = isMonthParam(params.month) ? params.month : thisMonth;
  const show: Filter =
    params.show === "in" || params.show === "out" ? params.show : "all";

  const all = await getIncome();
  const entries = all
    .filter((entry) => entry.date.slice(0, 7) === month)
    .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  const visible = entries.filter(
    ({ amount }) =>
      show === "all" || (show === "out" ? amount < 0 : amount >= 0),
  );
  const totals = sumCash(entries);
  // Everything recorded up to the end of this month, opening balance included.
  const balance = sumCash(
    all.filter((entry) => entry.date.slice(0, 7) <= month),
  ).net;

  const byType = new Map<string, Income[]>();
  for (const entry of entries) {
    const key = paymentKey(entry.payment_type);
    byType.set(key, [...(byType.get(key) ?? []), entry]);
  }

  const types = paymentTypes(all);
  const monthName = format(parseISO(`${month}-01`), "MMMM yyyy");
  // New entries start on today, or on the 1st when viewing another month.
  const defaultDate = month === thisMonth ? today : `${month}-01`;

  return (
    <section className='space-y-6'>
      <header className='flex flex-wrap items-end justify-between gap-3'>
        <div className='space-y-1'>
          <h1 className='text-2xl font-semibold'>Income</h1>
          <p className='text-sm text-muted-foreground'>
            Track money coming in and going out.
          </p>
        </div>
        <div className='flex gap-2'>
          <IncomeForm
            direction='in'
            defaultDate={defaultDate}
            paymentTypes={types}
          />
          <IncomeForm
            direction='out'
            defaultDate={defaultDate}
            paymentTypes={types}
          />
        </div>
      </header>

      <nav aria-label='Month' className='flex flex-wrap items-center gap-2'>
        <Button
          variant='outline'
          size='icon'
          nativeButton={false}
          aria-label='Previous month'
          render={<Link href={href(shiftMonth(month, -1), show)} />}>
          <LinkSpinner>
            <ChevronLeft aria-hidden='true' />
          </LinkSpinner>
        </Button>
        <h2 className='min-w-40 text-center text-lg font-semibold'>
          {monthName}
        </h2>
        <Button
          variant='outline'
          size='icon'
          nativeButton={false}
          aria-label='Next month'
          render={<Link href={href(shiftMonth(month, 1), show)} />}>
          <LinkSpinner>
            <ChevronRight aria-hidden='true' />
          </LinkSpinner>
        </Button>
        {month !== thisMonth && (
          <Button
            variant='ghost'
            nativeButton={false}
            render={<Link href={href(thisMonth, show)} />}>
            <LinkSpinner>This month</LinkSpinner>
          </Button>
        )}
      </nav>

      <dl className='grid grid-cols-2 gap-3 lg:grid-cols-4'>
        {(
          [
            ["Money in", totals.moneyIn],
            ["Money out", totals.moneyOut],
            ["Net for the month", totals.net],
            ["Balance at month end", balance],
          ] as const
        ).map(([label, value]) => (
          <div key={label} className='rounded-xl border bg-card p-4'>
            <dt className='text-sm text-muted-foreground'>{label}</dt>
            <dd
              className={cn(
                "text-xl font-semibold tabular-nums sm:text-2xl",
                value < 0 && "text-destructive",
              )}>
              {formatCurrency(value)}
            </dd>
          </div>
        ))}
      </dl>

      <div className='grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-start'>
        <Card className='min-w-0'>
          <CardHeader className='border-b'>
            <div className='flex flex-wrap items-center justify-between gap-3'>
              <div className='space-y-1'>
                <CardTitle>Entries</CardTitle>
                <CardDescription>
                  {visible.length === 1 ? "1 entry" : `${visible.length} entries`}
                </CardDescription>
              </div>
              <nav aria-label='Show' className='flex gap-1'>
                {filters.map(([value, label]) => (
                  <Button
                    key={value}
                    size='sm'
                    variant={show === value ? "default" : "ghost"}
                    nativeButton={false}
                    aria-current={show === value ? "true" : undefined}
                    render={<Link href={href(month, value)} scroll={false} />}>
                    {label}
                  </Button>
                ))}
              </nav>
            </div>
          </CardHeader>
          <CardContent>
            {visible.length === 0 ?
              <p className='py-8 text-center text-sm text-muted-foreground'>
                {entries.length === 0 ?
                  `Nothing recorded for ${monthName}.`
                : `No money ${show} in ${monthName}.`}
              </p>
            : <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>From / paid to</TableHead>
                    <TableHead className='hidden sm:table-cell'>
                      Payment
                    </TableHead>
                    <TableHead className='text-right'>Amount</TableHead>
                    <TableHead>
                      <span className='sr-only'>Actions</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visible.map((entry) => (
                    <TableRow key={entry.id}>
                      <TableCell className='align-top'>
                        {format(parseDay(entry.date), "MMM d")}
                      </TableCell>
                      <TableCell className='whitespace-normal align-top wrap-anywhere'>
                        <span className='font-medium'>{entry.payee}</span>
                        {entry.description && (
                          <span className='block text-muted-foreground'>
                            {entry.description}
                          </span>
                        )}
                        <span className='block text-xs text-muted-foreground sm:hidden'>
                          {paymentLabel(entry.payment_type)}
                        </span>
                      </TableCell>
                      <TableCell className='hidden align-top sm:table-cell'>
                        {paymentLabel(entry.payment_type)}
                      </TableCell>
                      <TableCell
                        className={cn(
                          "text-right align-top font-medium tabular-nums",
                          entry.amount < 0 && "text-destructive",
                        )}>
                        {formatCurrency(entry.amount)}
                      </TableCell>
                      <TableCell className='w-0 align-top'>
                        <EntryMenu entry={entry} paymentTypes={types} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            }
          </CardContent>
        </Card>

        {byType.size > 0 && (
          <Card>
            <CardHeader className='border-b'>
              <CardTitle>By payment type</CardTitle>
              <CardDescription>Net for {monthName}</CardDescription>
            </CardHeader>
            <CardContent>
              <dl className='grid gap-3 text-sm'>
                {[...byType]
                  .sort(([a], [b]) => a.localeCompare(b))
                  .map(([type, list]) => {
                    const sums = sumCash(list);
                    return (
                      <div key={type} className='flex justify-between gap-3'>
                        <dt>
                          {paymentLabel(type)}
                          <span className='block text-xs text-muted-foreground tabular-nums'>
                            {formatCurrency(sums.moneyIn)} in ·{" "}
                            {formatCurrency(sums.moneyOut)} out
                          </span>
                        </dt>
                        <dd
                          className={cn(
                            "font-medium tabular-nums",
                            sums.net < 0 && "text-destructive",
                          )}>
                          {formatCurrency(sums.net)}
                        </dd>
                      </div>
                    );
                  })}
              </dl>
            </CardContent>
          </Card>
        )}
      </div>
    </section>
  );
}
