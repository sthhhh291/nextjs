import { parseDay } from "@/lib/utils";
import type { Estimate } from "@/types";

export default function EstimateHeader({ estimate }: { estimate: Estimate }) {
  const title =
    estimate.estimate_type === "repair_order" ? "Repair Order" : "Estimate";
  return (
    <header className='flex flex-wrap items-start justify-between gap-4 border-b pb-4'>
      <div className='space-y-0.5'>
        <p className='text-xl font-bold'>Chuck&apos;s Car Care, Inc.</p>
        <p>4007 Pontoon Road</p>
        <p>Pontoon Beach, IL 62040</p>
        <p>(618) 931-2064</p>
      </div>
      <div className='space-y-0.5 text-right'>
        <h1 className='text-xl font-bold'>
          {title} #{estimate.id}
        </h1>
        <p>{parseDay(estimate.date).toLocaleDateString("en-US")}</p>
      </div>
    </header>
  );
}
