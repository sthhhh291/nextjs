import type { Metadata } from "next";
import { RememberOpened } from "@/components/recent-records";
import {
  getCarById,
  getCarYearTotals,
  getEstimatesByCarId,
} from "@/actions/car";
import {
  getCustomerById,
  getCustomerEmails,
  getCustomerPhones,
} from "@/actions/customer";
import CarHeader from "@/app/(loggedin)/ui/car-header";
import CarYearTotals from "@/app/(loggedin)/ui/car-year-totals";
import EstimateHistory from "@/app/(loggedin)/ui/estimate-history";
import {
  CustomerSummary,
  VehicleSummary,
} from "@/app/(loggedin)/ui/estimate-summary";
import { CardLoading } from "@/components/detail-page-loading";
import type { Car, Email, Estimate, Phone } from "@/types";
import { linkedRecord, recordOrNotFound } from "@/lib/record-or-not-found";
import { vehicleTitle } from "@/lib/vehicle";
import { Suspense } from "react";

// The page itself reports a record that can't be loaded.
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const id = Number((await params).id);
  const car: Car | null = await getCarById(id).catch(() => null);
  return { title: (car && vehicleTitle(car)) || "Vehicle" };
}

export default async function CarPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const carId = Number((await params).id);
  const showAll = (await searchParams).history === "all";
  const carPromise = getCarById(carId);
  const estimatesPromise: Promise<Estimate[]> = getEstimatesByCarId(carId);
  const totalsPromise = getCarYearTotals(carId);
  const car = await recordOrNotFound(carPromise, [estimatesPromise]);
  const estimates = await estimatesPromise;
  const customerPromise = linkedRecord(
    getCustomerById(car.customer_id),
    "customer",
  );
  const phonesPromise: Promise<Phone[]> = getCustomerPhones(car.customer_id);
  const emailsPromise: Promise<Email[]> = getCustomerEmails(car.customer_id);
  const [customer, phones, emails] = await Promise.all([
    customerPromise,
    phonesPromise,
    emailsPromise,
  ]);
  // Mileage is recorded on estimates; show the most recent one that has it.
  const lastMileage = estimates
    .filter(({ mileage }) => mileage > 0)
    .sort((a, b) => b.date.localeCompare(a.date))[0]?.mileage;

  return (
    <section className='space-y-6'>
      <RememberOpened kind='cars' id={car.id} />
      <CarHeader
        car={car}
        customer={customer}
        estimateCount={estimates.length}
      />
      <div className='grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-6'>
        <div className='min-w-0'>
          <EstimateHistory
            carId={car.id}
            estimates={estimates}
            showAll={showAll}
          />
        </div>
        {/* On small screens the side column dissolves into the page's grid, so
            the vehicle can move above its history. */}
        <aside className='contents lg:sticky lg:top-6 lg:grid lg:gap-4'>
          <VehicleSummary
            car={car}
            mileage={lastMileage ?? 0}
            isCurrentPage
            className='max-lg:order-first'
          />
          <CustomerSummary customer={customer} phones={phones} emails={emails} />
          <Suspense fallback={<CardLoading title='Totals by year' />}>
            <LoadedTotals totals={totalsPromise} />
          </Suspense>
        </aside>
      </div>
    </section>
  );
}

async function LoadedTotals({
  totals,
}: {
  totals: ReturnType<typeof getCarYearTotals>;
}) {
  return <CarYearTotals totals={await totals} />;
}
