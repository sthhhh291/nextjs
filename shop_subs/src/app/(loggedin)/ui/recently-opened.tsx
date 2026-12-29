import { cookies } from "next/headers";
import { Suspense, type ReactNode } from "react";
import { getCarById } from "@/actions/car";
import { getCustomerById } from "@/actions/customer";
import { getEstimateById } from "@/actions/estimate";
import { LoadingLine } from "@/components/loading-line";
import { RecentUpdater } from "@/components/recent-records";
import { parseRecent, recentCookie, type RecentKind } from "@/lib/recent";
import { vehicleDetails, vehicleTitle } from "@/lib/vehicle";
import { CustomerLink, EstimateLink, VehicleLink } from "./record-links";

const orNull = <T,>(record: Promise<T | null>) => record.catch(() => null);

const customerName = async (id: number) => {
  const customer = await orNull(getCustomerById(id));
  return customer && `${customer.first_name} ${customer.last_name}`.trim();
};

// How to draw each kind of record. null when it was deleted or didn't load.
const drawers: Record<RecentKind, (id: number) => Promise<ReactNode>> = {
  customers: async (id) => {
    const name = await customerName(id);
    return name === null ? null : <CustomerLink key={id} id={id} name={name} />;
  },
  cars: async (id) => {
    const car = await orNull(getCarById(id));
    if (!car) return null;
    return (
      <VehicleLink
        key={id}
        id={id}
        title={vehicleTitle(car)}
        facts={[await customerName(car.customer_id), vehicleDetails(car)]}
      />
    );
  },
  estimates: async (id) => {
    const estimate = await orNull(getEstimateById(id));
    if (!estimate) return null;
    const car = await orNull(getCarById(estimate.car_id));
    return (
      <EstimateLink
        key={id}
        estimate={estimate}
        car={car && vehicleTitle(car)}
        customer={car && (await customerName(car.customer_id))}
      />
    );
  },
};

export async function RecentList({
  kind,
  ids,
}: {
  kind: RecentKind;
  ids: number[];
}) {
  const links = (await Promise.all(ids.map(drawers[kind]))).filter(Boolean);
  if (links.length === 0) return null;
  return (
    <section className='grid gap-2'>
      <h2 className='text-sm font-medium'>Recently opened</h2>
      <div className='grid gap-2 sm:grid-cols-2'>{links}</div>
    </section>
  );
}

// What a search page shows before the first search: the records of this kind
// opened last on this browser, or `hint` when there are none yet.
export async function recentlyOpened(
  kind: RecentKind,
  hint: string,
): Promise<ReactNode> {
  const ids = parseRecent((await cookies()).get(recentCookie(kind))?.value);
  return (
    <>
      <RecentUpdater kind={kind} ids={ids} />
      {ids.length > 0 ?
        <Suspense fallback={<LoadingLine label='Loading recently opened' />}>
          <RecentList kind={kind} ids={ids} />
        </Suspense>
      : <p className='text-sm text-muted-foreground'>{hint}</p>}
    </>
  );
}
