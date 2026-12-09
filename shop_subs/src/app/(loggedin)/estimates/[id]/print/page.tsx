import { getCarById } from "@/actions/car";
import { getCustomerAddresses, getCustomerById, getCustomerEmails, getCustomerPhones } from "@/actions/customer";
import { getEstimateById, getSubsByEstimateId, getTotalsById } from "@/actions/estimate";
import { getLaborPartsOilBySubId } from "@/actions/sub-estimate";
import EstimatePrint from "@/app/(loggedin)/ui/estimate-print";
import { Estimate, Sub_estimate, Totals } from "@/types";
import { notFound } from "next/navigation";
import EstimateHeader from "./header";
import EstimateDetailPrint from "./estimate-detail";
import SubEstimatePrint from "./subs";
import TotalsPrint from "./totals";

export default async function EstimatePrintPage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const estimateId = Number((await params).id);
    if (!Number.isInteger(estimateId) || estimateId < 1) notFound();

    const estimatePromise: Promise<Estimate> = getEstimateById(estimateId);
    const subPromise: Promise<Sub_estimate[]> = getSubsByEstimateId(estimateId);
    const totalsPromise: Promise<Totals> = getTotalsById(estimateId);
    const [estimate, subs, totals] = await Promise.all([estimatePromise, subPromise, totalsPromise]);
    // Wait for every sub's items before rendering; forEach(async) doesn't wait.
    await Promise.all(
        subs.map(async (sub) => {
            const laborPartsOil = await getLaborPartsOilBySubId(sub.id);
            sub.labor = laborPartsOil.labor;
            sub.parts = laborPartsOil.parts;
            sub.oil = laborPartsOil.oil;
            sub.totals = laborPartsOil.totals;
        }),
    );
    // const estimate = await getEstimateById(estimateId);
    const car = await getCarById(estimate.car_id);
    const customer = await getCustomerById(car.customer_id);
    const phonesPromise = getCustomerPhones(customer.id);
    const emailsPromise = getCustomerEmails(customer.id);
    const addressesPromise = getCustomerAddresses(customer.id);
    const [phones, emails, addresses] = await Promise.all([
        phonesPromise,
        emailsPromise,
        addressesPromise,
    ]);
    customer.phones = phones;
    customer.emails = emails;
    customer.addresses = addresses;

    // return <EstimatePrint estimate={estimate} car={car} customer={customer} subs={subs} />;
    return (
        <>
        <EstimateHeader />
        <EstimateDetailPrint estimate={estimate} car={car} customer={customer} />
        <SubEstimatePrint subs={subs} />
        {/* Only the customer-facing notes print; private_notes stay in the shop. */}
        {estimate.public_notes?.trim() && (
            <div className='mb-2 border border-border p-2'>
                <h2 className='font-semibold'>Notes</h2>
                <p className='whitespace-pre-wrap'>{estimate.public_notes}</p>
            </div>
        )}
        <TotalsPrint totals={totals} />
        {/* <EstimatePrint estimate={estimate} car={car} customer={customer} subs={subs} /> */}
        </>
    )
}