import type { ReactNode } from "react";
import ColumnChart, { type ChartSeries } from "@/components/column-chart";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { sumTotals, type EstimateSums, type Period } from "@/lib/reports";
import { cn, formatCurrency } from "@/lib/utils";

// The pieces the reports are put together from.

export const estimateSeries: ChartSeries[] = [
  { key: "labor_total", label: "Labor", color: "var(--chart-1)" },
  { key: "parts_total", label: "Parts", color: "var(--chart-2)" },
  { key: "oil_total", label: "Oil", color: "var(--chart-3)" },
  { key: "shop_fees", label: "Shop fees", color: "var(--chart-4)" },
  { key: "tax", label: "Tax", color: "var(--chart-5)" },
];

export const estimateColumns: [keyof EstimateSums, string][] = [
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

/** A chart column per period, from a row of amounts per period. */
export function chartColumns(
  periods: Period[],
  rows: Record<string, number>[],
) {
  return periods.map((period, i) => ({
    id: period.begin,
    label: period.label,
    name: period.name,
    values: rows[i],
  }));
}

/** The first column of a FiguresTable with a row per period. */
export function periodNames(periods: Period[]) {
  return periods.map(({ begin, name }) => ({ id: begin, name }));
}

export function Tiles({ items }: { items: [label: string, value: number][] }) {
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

// The figures behind a chart: a row per period (or other item) and a total.
export function FiguresTable<Key extends string>({
  heading = "Period",
  names,
  rows,
  total,
  columns,
}: {
  /** Title of the first column. */
  heading?: string;
  /** What each row is, in the order of `rows`. */
  names: { id: string; name: ReactNode }[];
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
          <TableHead>{heading}</TableHead>
          {columns.map(([key, label]) => (
            <TableHead key={key} className='text-right'>
              {label}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {names.map(({ id, name }, i) => (
          <TableRow key={id}>
            <TableHead scope='row' className='font-normal'>
              {name}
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

export function Section({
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

export function LoadError({ what }: { what: string }) {
  return (
    <p
      role='alert'
      className='rounded-xl border border-dashed px-4 py-8 text-center text-sm text-muted-foreground'>
      Couldn&apos;t load {what}. Reload the page to try again.
    </p>
  );
}

// Estimate totals over time: the headline figures, what they're made up of, and
// the table behind it. `rows` has the sums of each period.
export function EstimateFigures({
  periods,
  rows,
}: {
  periods: Period[];
  rows: EstimateSums[];
}) {
  const total = sumTotals(rows);
  return (
    <>
      <Tiles
        items={[
          ["Total", total.grand_total],
          ["Subtotal", total.sub_total],
          ["Cost", total.cost_total],
          ["Margin", total.margin],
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
            columns={chartColumns(periods, rows)}
            totalLabel='Total'
          />
          <FiguresTable
            names={periodNames(periods)}
            rows={rows}
            total={total}
            columns={estimateColumns}
          />
        </CardContent>
      </Card>
    </>
  );
}
