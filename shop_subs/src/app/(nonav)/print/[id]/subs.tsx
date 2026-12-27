import { isBlankLabor, isBlankPart } from "@/lib/estimate";
import { formatCurrency } from "@/lib/utils";
import type { Labor, Part, Sub_estimate } from "@/types";

const cell = "border-b px-2 py-1.5 align-top";
const money = `${cell} text-right tabular-nums whitespace-nowrap`;

function PartRows({ label, items }: { label: string; items: Part[] }) {
  return (
    <>
      <tr>
        <th colSpan={5} className='px-2 pt-3 pb-1 text-left text-xs font-semibold uppercase text-muted-foreground'>
          {label}
        </th>
      </tr>
      {items.map((item) => (
        <tr key={item.id}>
          <td className={cell}>{item.description}</td>
          <td className={cell}>
            {[item.manufacturer, item.part_number].filter(Boolean).join(" ")}
          </td>
          <td className={`${cell} text-right tabular-nums`}>{item.quantity}</td>
          <td className={money}>{formatCurrency(item.price)}</td>
          <td className={money}>{formatCurrency(item.price * item.quantity)}</td>
        </tr>
      ))}
    </>
  );
}

function LaborRows({ items }: { items: Labor[] }) {
  return (
    <>
      <tr>
        <th colSpan={5} className='px-2 pt-3 pb-1 text-left text-xs font-semibold uppercase text-muted-foreground'>
          Labor
        </th>
      </tr>
      {items.map((item) => (
        <tr key={item.id}>
          <td className={cell} colSpan={4}>
            {item.description}
          </td>
          <td className={money}>{formatCurrency(item.price)}</td>
        </tr>
      ))}
    </>
  );
}

// One table per job. Blank rows and sections with no items are left out, and
// each job ends with its own subtotal.
export default function SubEstimatePrint({ subs }: { subs: Sub_estimate[] }) {
  if (subs.length === 0) {
    return <p className='text-muted-foreground'>No jobs to print.</p>;
  }
  return (
    <div className='space-y-4'>
      {subs.map((sub) => {
        const labor = (sub.labor ?? []).filter((item) => !isBlankLabor(item));
        const parts = (sub.parts ?? []).filter((item) => !isBlankPart(item));
        const oil = (sub.oil ?? []).filter((item) => !isBlankPart(item));
        const empty = !labor.length && !parts.length && !oil.length;
        return (
          <table
            key={sub.id}
            className='w-full table-fixed border-collapse break-inside-avoid rounded-md border'>
            {/* Fixed widths so the columns line up from one job to the next. */}
            <colgroup>
              <col />
              <col className='w-[24%]' />
              <col className='w-[8%]' />
              <col className='w-[13%]' />
              <col className='w-[13%]' />
            </colgroup>
            <thead>
              <tr className='bg-muted'>
                <th colSpan={5} className='px-2 py-1.5 text-left text-base font-semibold'>
                  {sub.description}
                </th>
              </tr>
              {(parts.length > 0 || oil.length > 0) && (
                <tr className='text-xs text-muted-foreground'>
                  <th className='px-2 pt-2 text-left font-medium'>Description</th>
                  <th className='px-2 pt-2 text-left font-medium'>Part</th>
                  <th className='px-2 pt-2 text-right font-medium'>Qty</th>
                  <th className='px-2 pt-2 text-right font-medium'>Price</th>
                  <th className='px-2 pt-2 text-right font-medium'>Amount</th>
                </tr>
              )}
            </thead>
            <tbody>
              {labor.length > 0 && <LaborRows items={labor} />}
              {parts.length > 0 && <PartRows label='Parts' items={parts} />}
              {oil.length > 0 && <PartRows label='Oil and fluids' items={oil} />}
              {empty && (
                <tr>
                  <td colSpan={5} className='px-2 py-2 text-muted-foreground'>
                    No items.
                  </td>
                </tr>
              )}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={4} className='px-2 py-1.5 text-right font-medium'>
                  Job subtotal
                </td>
                <td className='px-2 py-1.5 text-right font-semibold tabular-nums whitespace-nowrap'>
                  {formatCurrency(sub.totals?.sub_total)}
                </td>
              </tr>
            </tfoot>
          </table>
        );
      })}
    </div>
  );
}
