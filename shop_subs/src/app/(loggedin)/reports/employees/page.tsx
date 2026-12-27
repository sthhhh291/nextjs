import type { Metadata } from "next";
import Link from "next/link";
import { getEmployees } from "@/actions/employees";
import { getTotalsByEmployee } from "@/actions/totals";
import ColumnChart from "@/components/column-chart";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { shopToday } from "@/lib/income";
import { createLimiter } from "@/lib/limit";
import {
  parseRange,
  presetRanges,
  splitRange,
  sumTotals,
  type EstimateSums,
} from "@/lib/reports";
import type { Employee } from "@/types";
import { EmployeePicker, RangePicker } from "../report-controls";
import {
  chartColumns,
  estimateColumns,
  EstimateFigures,
  estimateSeries,
  FiguresTable,
  LoadError,
  periodNames,
  Section,
} from "../report-parts";
import { LOADED_AT_ONCE } from "../report-view";

export const metadata: Metadata = { title: "Report by employee" };

// Estimates without an employee are listed under this key.
const UNASSIGNED = "none";
// Employees past this many share one color and are combined in the chart.
const CHART_COLORS = 5;

type Person = { key: string; name: string; firstName: string };

// Estimate totals by the employee each estimate is assigned to: everyone
// compared, or one person over time.
export default async function EmployeeReportPage({
  searchParams,
}: {
  searchParams: Promise<{
    from?: string | string[];
    to?: string | string[];
    employee?: string | string[];
  }>;
}) {
  const params = await searchParams;
  const today = shopToday();
  const { from, to } = parseRange(params.from, params.to, today);
  const periods = splitRange(from, to);

  const limit = createLimiter(LOADED_AT_ONCE);
  const [employees, totals] = await Promise.all([
    // Without names, the report still works with employee numbers.
    getEmployees().catch(() => []) as Promise<Employee[]>,
    Promise.all(
      periods.map(({ begin, end }) =>
        limit(() => getTotalsByEmployee(begin, end)),
      ),
    ).catch(() => null),
  ]);

  // The sums of each period, by employee.
  const byPeriod = (totals ?? []).map(
    (list) =>
      new Map(
        list.map((item) => [
          String(item.employee_id ?? UNASSIGNED),
          sumTotals([{ ...item, employee_id: item.employee_id ?? 0 }]),
        ]),
      ),
  );
  const none = sumTotals([]);
  const rowsFor = (key: string): EstimateSums[] =>
    byPeriod.map((sums) => sums.get(key) ?? none);

  // Everyone on the employees page, anyone else who has estimates, and
  // estimates without an employee. Sorted by number, so a person's color
  // doesn't depend on the dates shown.
  const people: Person[] = [...employees]
    .sort((a, b) => a.id - b.id)
    .map(({ id, first_name, last_name }) => ({
      key: String(id),
      name: `${first_name} ${last_name}`.trim() || `Employee ${id}`,
      firstName: first_name?.trim() || `Employee ${id}`,
    }));
  const known = new Set(people.map(({ key }) => key));
  const withWork = new Set(byPeriod.flatMap((sums) => [...sums.keys()]));
  for (const key of [...withWork].sort((a, b) => Number(a) - Number(b))) {
    if (known.has(key) || key === UNASSIGNED) continue;
    people.push({
      key,
      name: `Employee ${key}`,
      firstName: `Employee ${key}`,
    });
  }
  if (withWork.has(UNASSIGNED) || params.employee === UNASSIGNED) {
    people.push({
      key: UNASSIGNED,
      name: "No employee",
      firstName: "None",
    });
  }
  const person = people.find(({ key }) => key === params.employee);

  const linkTo = (key: string) =>
    `/reports/employees?${new URLSearchParams({ from, to, employee: key })}`;

  return (
    <div className='space-y-8 pt-6'>
      <header className='space-y-3'>
        <h1 className='text-2xl font-semibold'>
          {person ? person.name : "Report by employee"}
        </h1>
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <EmployeePicker
            value={person?.key ?? "all"}
            employees={people.map(({ key, name }) => ({
              value: key,
              label: name,
            }))}
          />
          <RangePicker from={from} to={to} presets={presetRanges(today)} />
        </div>
      </header>

      {!totals ?
        <LoadError what='employee totals' />
      : person ?
        <Section
          title='Estimates'
          description={
            person.key === UNASSIGNED ?
              "Estimates that aren't assigned to an employee, whether or not they have been paid."
            : `Estimates assigned to ${person.name}, whether or not they have been paid.`
          }>
          <EstimateFigures periods={periods} rows={rowsFor(person.key)} />
        </Section>
      : <Comparison
          people={people.filter(({ key }) => withWork.has(key))}
          everyone={people}
          periods={periods}
          rowsFor={rowsFor}
          linkTo={linkTo}
        />
      }
    </div>
  );
}

function Comparison({
  people,
  everyone,
  periods,
  rowsFor,
  linkTo,
}: {
  /** Those with estimates in the range. */
  people: Person[];
  /** All of them, which decides each person's color. */
  everyone: Person[];
  periods: ReturnType<typeof splitRange>;
  rowsFor: (key: string) => EstimateSums[];
  linkTo: (key: string) => string;
}) {
  if (people.length === 0) {
    return (
      <p className='rounded-xl border border-dashed px-4 py-8 text-center text-sm text-muted-foreground'>
        No estimates in these dates.
      </p>
    );
  }

  const rows = people.map(({ key }) => sumTotals(rowsFor(key)));
  const total = sumTotals(rows);

  // Estimates without an employee are gray, so they don't use up a color.
  const colored = everyone
    .filter(({ key }) => key !== UNASSIGNED)
    .slice(0, CHART_COLORS)
    .map(({ key }) => key);
  const gray = "var(--muted-foreground)";
  const named = people.filter(({ key }) => colored.includes(key));
  const others = people.filter(({ key }) => !colored.includes(key));
  const series = [
    ...named.map(({ key, name }) => ({
      key,
      label: name,
      color: `var(--chart-${colored.indexOf(key) + 1})`,
    })),
    ...(others.length > 0 ?
      [
        {
          key: "others",
          label: others.length === 1 ? others[0].name : "Others",
          color: gray,
        },
      ]
    : []),
  ];

  const totalsOf = new Map(
    people.map(({ key }) => [
      key,
      rowsFor(key).map((sums) => sums.grand_total),
    ]),
  );
  const amount = (key: string, i: number) => totalsOf.get(key)?.[i] ?? 0;
  // Each period's total per person; the chart also needs "others" combined.
  const overTime = periods.map((_, i) => {
    const row: Record<string, number> = { others: 0, total: 0 };
    for (const { key } of people) {
      row[key] = amount(key, i);
      row.total += row[key];
      if (!colored.includes(key)) row.others += row[key];
    }
    return row;
  });
  const overTimeTotal: Record<string, number> = {};
  for (const row of overTime) {
    for (const [key, value] of Object.entries(row)) {
      overTimeTotal[key] = (overTimeTotal[key] ?? 0) + value;
    }
  }

  return (
    <Section
      title='Estimates'
      description='Each estimate counts for the employee it is assigned to, whether or not it has been paid.'>
      <Card>
        <CardHeader>
          <CardTitle>Total by employee</CardTitle>
        </CardHeader>
        <CardContent className='grid grid-cols-1 gap-6'>
          <ColumnChart
            label='Labor, parts, oil, shop fees and tax on estimates for each employee'
            layout='stacked'
            series={estimateSeries}
            columns={people.map(({ key, name, firstName }, i) => ({
              id: key,
              label: firstName,
              name,
              values: rows[i],
            }))}
            totalLabel='Total'
          />
          <FiguresTable
            heading='Employee'
            names={people.map(({ key, name }) => ({
              id: key,
              name: (
                <Link
                  href={linkTo(key)}
                  className='font-medium underline-offset-4 hover:underline'>
                  {name}
                </Link>
              ),
            }))}
            rows={rows}
            total={total}
            columns={estimateColumns}
          />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Total over time</CardTitle>
        </CardHeader>
        <CardContent className='grid grid-cols-1 gap-6'>
          <ColumnChart
            label='Estimate totals of each employee for each period'
            layout='stacked'
            series={series}
            columns={chartColumns(periods, overTime)}
            totalLabel='Total'
          />
          <FiguresTable
            names={periodNames(periods)}
            rows={overTime}
            total={overTimeTotal}
            columns={[
              ...people.map(({ key, name }): [string, string] => [key, name]),
              ["total", "Total"],
            ]}
          />
        </CardContent>
      </Card>
    </Section>
  );
}
