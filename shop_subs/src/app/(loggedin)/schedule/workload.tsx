import { formatCurrency } from "@/lib/utils";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export type EmployeeLoad = {
  /** null for estimates with no (or an unknown) employee. */
  id: number | null;
  name: string;
  jobs: number;
  hours: number;
  /** Total of this employee's repair orders for the day. */
  repairOrderTotal: number;
};

function formatHours(hours: number) {
  return hours.toLocaleString(undefined, { maximumFractionDigits: 2 });
}

// Hours, jobs and repair-order dollars per employee for one day, busiest
// first, with a bar against the busiest so uneven days stand out.
export default function Workload({ loads }: { loads: EmployeeLoad[] }) {
  const maxHours = Math.max(0, ...loads.map((load) => load.hours));
  const totalHours = loads.reduce((sum, load) => sum + load.hours, 0);
  const working = loads.filter((load) => load.jobs > 0 && load.id !== null);
  const average = working.length ? totalHours / working.length : 0;

  return (
    <Card className='h-fit'>
      <CardHeader className='border-b'>
        <CardTitle>Workload</CardTitle>
        <CardDescription>
          {working.length === 0 ?
            "No one is booked this day."
          : `${formatHours(average)} h average across ${working.length} ${working.length === 1 ? "employee" : "employees"}`}
        </CardDescription>
      </CardHeader>
      <CardContent className='pt-4'>
        {loads.length === 0 ?
          <p className='text-sm text-muted-foreground'>No employees found.</p>
        : <ul className='grid gap-3'>
            {loads.map((load) => {
              const percent = maxHours ? (load.hours / maxHours) * 100 : 0;
              const idle = load.jobs === 0;
              return (
                <li key={load.id ?? "unassigned"} className='grid gap-1'>
                  <div className='flex items-baseline justify-between gap-3 text-sm'>
                    <span
                      className={
                        idle ? "truncate text-muted-foreground" : (
                          "truncate font-medium"
                        )
                      }>
                      {load.name}
                    </span>
                    <span className='shrink-0 tabular-nums'>
                      {formatHours(load.hours)} h
                    </span>
                  </div>
                  <div
                    className='h-1.5 overflow-hidden rounded-full bg-muted'
                    role='presentation'>
                    <div
                      className='h-full rounded-full bg-primary'
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                  <p className='text-xs text-muted-foreground'>
                    {idle ?
                      "Nothing booked"
                    : <>
                        {load.jobs} {load.jobs === 1 ? "job" : "jobs"}
                        {load.repairOrderTotal > 0 &&
                          ` · ${formatCurrency(load.repairOrderTotal)} in repair orders`}
                      </>
                    }
                  </p>
                </li>
              );
            })}
          </ul>
        }
      </CardContent>
    </Card>
  );
}
