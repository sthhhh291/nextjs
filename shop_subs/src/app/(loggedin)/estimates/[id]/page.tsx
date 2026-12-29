import type { Metadata } from "next";
import { RememberOpened } from "@/components/recent-records";
import {
  getEstimateById,
  getSubsByEstimateId,
  getTotalsById,
} from "@/actions/estimate";
import { getCarById } from "@/actions/car";
import {
  getCustomerById,
  getCustomerEmails,
  getCustomerPhones,
} from "@/actions/customer";
import { getEmployees } from "@/actions/employees";
import { getLaborPartsOilBySubId } from "@/actions/sub-estimate";
import type {
  Email,
  Employee,
  Phone,
  Sub_estimate,
  Totals,
} from "@/types";
import EstimateHeader from "@/app/(loggedin)/ui/estimate-header";
import {
  CustomerSummary,
  EstimateNotes,
  TotalsCard,
  VehicleSummary,
} from "@/app/(loggedin)/ui/estimate-summary";
import SubEstimateCard from "@/app/(loggedin)/ui/sub-estimate-card";
import SubForm from "@/app/(loggedin)/ui/sub-form";
import { linkedRecord, recordOrNotFound } from "@/lib/record-or-not-found";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  return { title: `Estimate #${(await params).id}` };
}

export default async function EstimatePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const estimateId = Number((await params).id);
  const estimatePromise = getEstimateById(estimateId);
  const subsPromise: Promise<Sub_estimate[]> = getSubsByEstimateId(estimateId);
  const totalsPromise: Promise<Totals> = getTotalsById(estimateId);
  // The page still works without employee names.
  const employeesPromise: Promise<Employee[]> = getEmployees().catch(() => []);
  const estimate = await recordOrNotFound(estimatePromise, [
    subsPromise,
    totalsPromise,
  ]);
  const [subs, totals, employees] = await Promise.all([
    subsPromise,
    totalsPromise,
    employeesPromise,
  ]);
  const car = await linkedRecord(getCarById(estimate.car_id), "vehicle");
  const customerPromise = linkedRecord(
    getCustomerById(car.customer_id),
    "customer",
  );
  const phonesPromise: Promise<Phone[]> = getCustomerPhones(car.customer_id);
  const emailsPromise: Promise<Email[]> = getCustomerEmails(car.customer_id);
  const jobsPromise: Promise<Sub_estimate[]> = Promise.all(
    subs.map(async (sub) => ({
      ...sub,
      ...(await getLaborPartsOilBySubId(sub.id)),
    })),
  );
  const [customer, phones, emails, jobs] = await Promise.all([
    customerPromise,
    phonesPromise,
    emailsPromise,
    jobsPromise,
  ]);

  return (
    <section className='space-y-6'>
      <RememberOpened kind='estimates' id={estimate.id} />
      <EstimateHeader
        estimate={estimate}
        car={car}
        customer={customer}
        employees={employees}
      />
      <div className='grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-start lg:gap-6'>
        <div className='grid min-w-0 grid-cols-1 gap-4'>
          {jobs.map((job) => (
            <SubEstimateCard key={job.id} sub={job} />
          ))}
          {jobs.length === 0 && (
            <p className='rounded-xl border border-dashed px-4 py-8 text-center text-sm text-muted-foreground'>
              No services yet. Add one to start listing labor, parts and oil.
            </p>
          )}
          <div>
            <SubForm sub={null} estimate_id={estimate.id} />
          </div>
        </div>
        {/* On small screens the side column dissolves into the page's grid, so
            the totals can move above the jobs while the rest stays below. */}
        <aside className='contents lg:sticky lg:top-6 lg:grid lg:gap-4'>
          <TotalsCard
            totals={totals}
            hours={estimate.hours}
            className='max-lg:order-first'
          />
          <CustomerSummary customer={customer} phones={phones} emails={emails} />
          <VehicleSummary car={car} mileage={estimate.mileage} />
          <EstimateNotes estimate={estimate} />
        </aside>
      </div>
    </section>
  );
}
