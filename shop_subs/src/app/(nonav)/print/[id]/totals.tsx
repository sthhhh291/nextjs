import { formatCurrency } from "@/lib/utils";
import type { Totals } from "@/types";

export type PrintTotals = Pick<
  Totals,
  | "labor_total"
  | "parts_total"
  | "oil_total"
  | "sub_total"
  | "shop_fees"
  | "tax"
  | "grand_total"
>;

export default function TotalsPrint({ totals }: { totals: PrintTotals }) {
  // Labor, parts and oil lines are left out when there are none.
  const rows: [string, number][] = [
    ...(
      [
        ["Labor", totals.labor_total],
        ["Parts", totals.parts_total],
        ["Oil and fluids", totals.oil_total],
      ] as [string, number][]
    ).filter(([, value]) => Number(value) !== 0),
    ["Subtotal", totals.sub_total],
    ["Shop fees", totals.shop_fees],
    ["Tax", totals.tax],
  ];
  return (
    <table className='ml-auto w-72 break-inside-avoid border-collapse'>
      <tbody>
        {rows.map(([label, value]) => (
          <tr key={label}>
            <td className='px-2 py-1'>{label}</td>
            <td className='px-2 py-1 text-right tabular-nums'>
              {formatCurrency(value)}
            </td>
          </tr>
        ))}
        <tr className='border-t text-base font-bold'>
          <td className='px-2 py-1.5'>Total</td>
          <td className='px-2 py-1.5 text-right tabular-nums'>
            {formatCurrency(totals.grand_total)}
          </td>
        </tr>
      </tbody>
    </table>
  );
}
