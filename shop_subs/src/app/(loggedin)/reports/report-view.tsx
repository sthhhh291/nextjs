import { scaleLinear } from "d3";
import type { ReactNode } from "react";
import { getIncome } from "@/actions/income";
import { getTotalsByRange } from "@/actions/totals";
import ColumnChart, { type ChartSeries } from "@/components/column-chart";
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
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { sumCash } from "@/lib/income";
import { createLimiter } from "@/lib/limit";
import {
  cashByPayee,
  entriesBetween,
  sumTotals,
  type EstimateSums,
  type Period,
} from "@/lib/reports";
import { cn, formatCurrency } from "@/lib/utils";
import type { Income, Totals } from "@/types";

const LOADED_AT_ONCE = 8;

const estimateSeries: ChartSeries[] = [
  { key: "labor_total", label: "Labor", color: "var(--chart-1)" },
  { key: "parts_total", label: "Parts", color: "var(--chart-2)" },
  { key: "oil_total", label: "Oil", color: "var(--chart-3)" },
  { key: "shop_fees", label: "Shop fees", color: "var(--chart-4)" },
  { key: "tax", label: "Tax", color: "var(--chart-5)" },
];

const cashSeries: ChartSeries[] = [
  { key: "moneyIn", label: "Money in", color: "var(--chart-1)" },
  { key: "moneyOut", label: "Money out", color: "var(--chart-2)" },
];

const estimateColumns: [keyof EstimateSums, string][] = [
  ["labor_total", "Labor"],
  ["parts_total", "Parts"],
  ["oil_total", "Oil"],
  ["sub_total", "Subtotal"],
  ["shop_fees", "Shop fees"],
  ["tax", "Tax"],
  ["grand_total", "Total"],
  ["cost_total", "Cost"],
  ["margin", "Margin"],
  ["parts_margin", "Parts margin"],
];

const cashColumns: [keyof ReturnType<typeof sumCash>, string][] = [
  ["moneyIn", "Money in"],
  ["moneyOut", "Money out"],
  ["net", "Net"],
];

function Tiles({ items }: { items: [label: string, value: number][] }) {
  return (
    <dl
      className={cn(
        "grid grid-cols-2 gap-3",
        items.length === 3 ? "sm:grid-cols-3" : "lg:grid-cols-4",
      )}>
      {items.map(([label, value]) => (
        <div key={label} className='rounded-xl border bg-card p-4'>
          <dt className='text-sm text-muted-foreground'>{label}</dt>
          <dd
            className={cn(
              "text-lg font-semibold sm:text-2xl",
              value < 0 && "text-destructive",
            )}>
            {formatCurrency(value)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

// The figures behind a chart: a row per period and a total.
function FiguresTable<Key extends string>({
  periods,
  rows,
  total,
  columns,
}: {
  periods: Period[];
  rows: Record<Key, number>[];
  total: Record<Key, number>;
  columns: [Key, string][];
}) {
  const cells = (row: Record<Key, number>) =>
    columns.map(([key]) => (
      <TableCell
        key={key}
        className={cn(
          "text-right tabular-nums",
          row[key] < 0 && "text-destructive",
        )}>
        {formatCurrency(row[key])}
      </TableCell>
    ));
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Period</TableHead>
          {columns.map(([key, label]) => (
            <TableHead key={key} className='text-right'>
              {label}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {periods.map((period, i) => (
          <TableRow key={period.begin}>
            <TableHead scope='row' className='font-normal'>
              {period.name}
            </TableHead>
            {cells(rows[i])}
          </TableRow>
        ))}
      </TableBody>
      <TableFooter>
        <TableRow>
          <TableHead scope='row'>Total</TableHead>
          {cells(total)}
        </TableRow>
      </TableFooter>
    </Table>
  );
}

// Who money came from or went to, as ranked bars.
function PayeeCard({
  entries,
  direction,
}: {
  entries: Income[];
  direction: "in" | "out";
}) {
  const rows = cashByPayee(entries, direction);
  const { moneyIn, moneyOut } = sumCash(entries);
  const total = direction === "in" ? moneyIn : moneyOut;
  const width = scaleLinear()
    .domain([0, Math.max(...rows.map((row) => row.amount), 1)])
    .range([0, 100]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {direction === "in" ? "Where money came from" : "Where money went"}
        </CardTitle>
        <CardDescription>
          {formatCurrency(total)} {direction === "in" ? "in" : "out"}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {rows.length === 0 ?
          <p className='py-6 text-center text-muted-foreground'>
            {direction === "in" ?
              "No money in for this period."
            : "No expenses for this period."}
          </p>
        : <ul className='grid gap-3'>
            {rows.map((row) => (
              <li key={row.key} className='grid gap-1'>
                <div className='flex items-baseline justify-between gap-3'>
                  <span className='min-w-0 wrap-anywhere'>
                    {row.name}{" "}
                    <span className='text-xs text-muted-foreground'>
                      {row.count === 1 ? "1 entry" : `${row.count} entries`}
                    </span>
                  </span>
                  <span className='font-medium tabular-nums'>
                    {formatCurrency(row.amount)}
                  </span>
                </div>
                <div
                  aria-hidden='true'
                  className='h-2 rounded-r-sm'
                  style={{
                    width: `max(2px, ${width(row.amount)}%)`,
                    background: `var(--chart-${direction === "in" ? 1 : 2})`,
                  }}
                />
              </li>
            ))}
          </ul>
        }
      </CardContent>
    </Card>
  );
}

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className='space-y-4'>
      <div className='space-y-1'>
        <h2 className='text-lg font-semibold'>{title}</h2>
        <p className='text-sm text-muted-foreground'>{description}</p>
      </div>
      {children}
    </section>
  );
}

function LoadError({ what }: { what: string }) {
  return (
    <p
      role='alert'
      className='rounded-xl border border-dashed px-4 py-8 text-center text-sm text-muted-foreground'>
      Couldn&apos;t load {what}. Reload the page to try again.
    </p>
  );
}

// A report on the given periods: cash in and out from the income page, and the
// work on estimates. The two are kept apart, because an estimate and the
// payment for it are the same money.
export default async function ReportView({
  title,
  controls,
  periods,
}: {
  title: string;
  controls?: ReactNode;
  periods: Period[];
}) {
  const limit = createLimiter(LOADED_AT_ONCE);
  const [allIncome, totals] = await Promise.all([
    getIncome().catch(() => null),
    Promise.all(
      periods.map(({ begin, end }) =>
        limit((): Promise<Totals | null> => getTotalsByRange(begin, end)),
      ),
    ).catch(() => null),
  ]);

  const entries =
    allIncome &&
    entriesBetween(allIncome, periods[0].begin, periods[periods.length - 1].end);
  const cashRows =
    entries &&
    periods.map(({ begin, end }) =>
      sumCash(entriesBetween(entries, begin, end)),
    );
  const cash = entries && sumCash(entries);
  const estimateRows = totals && totals.map((item) => sumTotals([item]));
  const estimates = estimateRows && sumTotals(estimateRows);

  const toColumns = (rows: Record<string, number>[]) =>
    periods.map((period, i) => ({
      id: period.begin,
      label: period.label,
      name: period.name,
      values: rows[i],
    }));

  return (
    <div className='space-y-8 pt-6'>
      <header className='flex flex-wrap items-end justify-between gap-3'>
        <h1 className='text-2xl font-semibold'>{title}</h1>
        {controls}
      </header>

      <Section
        title='Income and expenses'
        description='Entries from the Income page.'>
        {entries && cash && cashRows ?
          <>
            <Tiles
              items={[
                ["Money in", cash.moneyIn],
                ["Money out", cash.moneyOut],
                ["Net", cash.net],
              ]}
            />
            <Card>
              <CardHeader>
                <CardTitle>Money in and out</CardTitle>
              </CardHeader>
              <CardContent className='grid grid-cols-1 gap-6'>
                <ColumnChart
                  label='Money in and money out for each period'
                  layout='grouped'
                  series={cashSeries}
                  columns={toColumns(cashRows)}
                />
                <FiguresTable
                  periods={periods}
                  rows={cashRows}
                  total={cash}
                  columns={cashColumns}
                />
              </CardContent>
            </Card>
            <div className='grid gap-4 lg:grid-cols-2 lg:items-start'>
              <PayeeCard entries={entries} direction='in' />
              <PayeeCard entries={entries} direction='out' />
            </div>
          </>
        : <LoadError what='income and expenses' />}
      </Section>

      <Section
        title='Estimates'
        description='All estimates dated in each period, whether or not they have been paid.'>
        {estimates && estimateRows ?
          <>
            <Tiles
              items={[
                ["Total", estimates.grand_total],
                ["Subtotal", estimates.sub_total],
                ["Cost", estimates.cost_total],
                ["Margin", estimates.margin],
              ]}
            />
            <Card>
              <CardHeader>
                <CardTitle>What estimates are made up of</CardTitle>
              </CardHeader>
              <CardContent className='grid grid-cols-1 gap-6'>
                <ColumnChart
                  label='Labor, parts, oil, shop fees and tax on estimates for each period'
                  layout='stacked'
                  series={estimateSeries}
                  columns={toColumns(estimateRows)}
                  totalLabel='Total'
                />
                <FiguresTable
                  periods={periods}
                  rows={estimateRows}
                  total={estimates}
                  columns={estimateColumns}
                />
              </CardContent>
            </Card>
          </>
        : <LoadError what='estimate totals' />}
      </Section>
    </div>
  );
}
