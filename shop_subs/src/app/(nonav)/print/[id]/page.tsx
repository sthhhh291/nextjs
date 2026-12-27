import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCarById } from "@/actions/car";
import {
  getCustomerAddresses,
  getCustomerById,
  getCustomerEmails,
  getCustomerPhones,
} from "@/actions/customer";
import {
  getEstimateById,
  getSubsByEstimateId,
  getTotalsById,
} from "@/actions/estimate";
import { getLaborPartsOilBySubId } from "@/actions/sub-estimate";
import type { Estimate, Sub_estimate, Totals } from "@/types";
import EstimateDetailPrint from "./estimate-detail";
import EstimateHeader from "./header";
import PrintButton from "./print-button";
import SubEstimatePrint from "./subs";
import TotalsPrint from "./totals";

type Params = { params: Promise<{ id: string }> };

function parseId(id: string) {
  const estimateId = Number(id);
  if (!Number.isInteger(estimateId) || estimateId < 1) notFound();
  return estimateId;
}

// The tab title is also the default file name when saving as PDF.
export async function generateMetadata({ params }: Params): Promise<Metadata> {
  return { title: { absolute: `Estimate #${parseId((await params).id)}` } };
}

export default async function EstimatePrintPage({ params }: Params) {
  const estimateId = parseId((await params).id);

  const [estimate, subs, totals]: [Estimate, Sub_estimate[], Totals] =
    await Promise.all([
      getEstimateById(estimateId),
      getSubsByEstimateId(estimateId),
      getTotalsById(estimateId),
    ]);
  // Jobs unchecked on the estimate page ("Print this job") are left out.
  const printed = subs.filter((sub) => sub.is_active !== false);
  // Wait for every job's items before rendering; forEach(async) doesn't wait.
  await Promise.all(
    printed.map(async (sub) => {
      const laborPartsOil = await getLaborPartsOilBySubId(sub.id);
      sub.labor = laborPartsOil.labor;
      sub.parts = laborPartsOil.parts;
      sub.oil = laborPartsOil.oil;
      sub.totals = laborPartsOil.totals;
    }),
  );

  const car = await getCarById(estimate.car_id);
  const customer = await getCustomerById(car.customer_id);
  const [phones, emails, addresses] = await Promise.all([
    getCustomerPhones(customer.id),
    getCustomerEmails(customer.id),
    getCustomerAddresses(customer.id),
  ]);
  customer.phones = phones;
  customer.emails = emails;
  customer.addresses = addresses;

  const hiddenCount = subs.length - printed.length;

  return (
    <>
      <div className='flex flex-wrap items-center justify-between gap-3 rounded-md border bg-muted p-3 print:hidden'>
        <p className='text-muted-foreground'>
          {hiddenCount === 0 ?
            "All jobs are on this printout."
          : `${hiddenCount} ${hiddenCount === 1 ? "job is" : "jobs are"} hidden from this printout and left out of the totals.`}
        </p>
        <PrintButton />
      </div>
      <EstimateHeader estimate={estimate} />
      <EstimateDetailPrint estimate={estimate} car={car} customer={customer} />
      <SubEstimatePrint subs={printed} />
      {/* Only the customer-facing notes print; private_notes stay in the shop. */}
      {estimate.public_notes?.trim() && (
        <section className='break-inside-avoid rounded-md border p-3'>
          <h2 className='mb-1 text-xs font-semibold uppercase text-muted-foreground'>
            Notes
          </h2>
          <p className='whitespace-pre-wrap'>{estimate.public_notes}</p>
        </section>
      )}
      {/* The API's estimate totals already leave out inactive (hidden) jobs
          and apply the per-estimate shop fee cap, so they are used as-is. */}
      <TotalsPrint totals={totals} />
    </>
  );
}
