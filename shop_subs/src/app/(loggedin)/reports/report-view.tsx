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
import { sumCash } from "@/lib/income";
import { createLimiter } from "@/lib/limit";
import {
  cashByPayee,
  entriesBetween,
  sumTotals,
  type Period,
} from "@/lib/reports";
import { formatCurrency } from "@/lib/utils";
import type { Income, Totals } from "@/types";
import {
  chartColumns,
  EstimateFigures,
  FiguresTable,
  LoadError,
  periodNames,
  Section,
  Tiles,
} from "./report-parts";

/** How many periods to ask the API for at a time. */
export const LOADED_AT_ONCE = 8;

const cashSeries: ChartSeries[] = [
  { key: "moneyIn", label: "Money in", color: "var(--chart-1)" },
  { key: "moneyOut", label: "Money out", color: "var(--chart-2)" },
];

const cashColumns: [keyof ReturnType<typeof sumCash>, string][] = [
  ["moneyIn", "Money in"],
  ["moneyOut", "Money out"],
  ["net", "Net"],
];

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
                  columns={chartColumns(periods, cashRows)}
                />
                <FiguresTable
                  names={periodNames(periods)}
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
        {estimateRows ?
          <EstimateFigures periods={periods} rows={estimateRows} />
        : <LoadError what='estimate totals' />}
      </Section>
    </div>
  );
}
