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
import { formatCurrency } from "@/lib/utils";
import type { YearTotals } from "@/types";

const YEARS_SHOWN = 5;

// Adds up rows as they are shown, in whole cents.
function addUp(rows: YearTotals[]) {
  let count = 0;
  let cents = 0;
  for (const row of rows) {
    count += row.count;
    cents += Math.round(row.grand_total * 100);
  }
  return { count, grand_total: cents / 100 };
}

// What a vehicle came to in the last years it was in, and altogether. Only
// repair orders count: an estimate may never have become work.
export default function CarYearTotals({
  totals,
}: {
  /** Null when they couldn't be loaded. */
  totals: YearTotals[] | null;
}) {
  const years = (totals ?? [])
    .filter((row) => row.estimate_type === "repair_order")
    .sort((a, b) => b.year - a.year);
  const earlier = years.slice(YEARS_SHOWN);
  const rows = [
    ...years
      .slice(0, YEARS_SHOWN)
      .map((row) => ({ ...row, label: String(row.year) })),
    ...(earlier.length > 0 ? [{ ...addUp(earlier), label: "Earlier" }] : []),
  ];
  const all = addUp(years);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Totals by year</CardTitle>
      </CardHeader>
      <CardContent>
        {!totals ?
          <p className='text-muted-foreground'>Couldn&apos;t load the totals.</p>
        : years.length === 0 ?
          <p className='text-muted-foreground'>No repair orders yet.</p>
        : <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Year</TableHead>
                <TableHead className='text-right'>Repair orders</TableHead>
                <TableHead className='text-right'>Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.label}>
                  <TableCell>{row.label}</TableCell>
                  <TableCell className='text-right tabular-nums'>
                    {row.count}
                  </TableCell>
                  <TableCell className='text-right tabular-nums'>
                    {formatCurrency(row.grand_total)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
            <TableFooter>
              <TableRow>
                <TableCell>All time</TableCell>
                <TableCell className='text-right tabular-nums'>
                  {all.count}
                </TableCell>
                <TableCell className='text-right tabular-nums'>
                  {formatCurrency(all.grand_total)}
                </TableCell>
              </TableRow>
            </TableFooter>
          </Table>
        }
      </CardContent>
    </Card>
  );
}
