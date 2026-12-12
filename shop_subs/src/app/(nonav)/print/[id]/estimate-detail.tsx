import { vehicleTitle } from "@/lib/vehicle";
import type { Car, Customer, Estimate } from "@/types";

// Customer and vehicle boxes. Empty fields are left out rather than printed
// as blank lines or bare labels.
export default function EstimateDetailPrint({
  estimate,
  car,
  customer,
}: {
  estimate: Estimate;
  car: Car;
  customer: Customer;
}) {
  const address = customer.addresses[0];
  const cityLine = address ?
      [
        address.city,
        [address.state, address.zip_code].filter(Boolean).join(" "),
      ]
        .filter(Boolean)
        .join(", ")
    : "";
  const vehicleLines: [string, string | number | null | undefined][] = [
    ["Engine", car.engine],
    ["License plate", car.license],
    ["VIN", car.vin],
    ["Mileage", estimate.mileage ? estimate.mileage.toLocaleString() : null],
  ];

  return (
    <div className='grid grid-cols-2 gap-4'>
      <section className='rounded-md border p-3'>
        <h2 className='mb-1 text-xs font-semibold uppercase text-muted-foreground'>
          Customer
        </h2>
        <p className='font-medium'>
          {customer.first_name} {customer.last_name}
        </p>
        {address?.street && <p>{address.street}</p>}
        {cityLine && <p>{cityLine}</p>}
        {customer.phones[0]?.number && <p>{customer.phones[0].number}</p>}
        {customer.emails[0]?.address && <p>{customer.emails[0].address}</p>}
      </section>
      <section className='rounded-md border p-3'>
        <h2 className='mb-1 text-xs font-semibold uppercase text-muted-foreground'>
          Vehicle
        </h2>
        <p className='font-medium'>{vehicleTitle(car)}</p>
        {vehicleLines
          .filter(([, value]) => value !== null && value !== undefined && String(value).trim())
          .map(([label, value]) => (
            <p key={label}>
              {label}: {value}
            </p>
          ))}
      </section>
    </div>
  );
}
