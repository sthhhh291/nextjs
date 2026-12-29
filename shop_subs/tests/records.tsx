import type { ReactElement } from "react";
import { deleteAddress, saveAddress } from "@/actions/address";
import { saveAdmin } from "@/actions/admin";
import { deleteCar, saveCar } from "@/actions/car";
import { deleteCustomer, saveCustomer } from "@/actions/customer";
import { deleteEmail, saveEmail } from "@/actions/email";
import { deleteEmployee, saveEmployee } from "@/actions/employees";
import { deleteEstimate, saveEstimate } from "@/actions/estimate";
import { deleteIncome, saveIncome } from "@/actions/income";
import { deleteLabor, saveLabor } from "@/actions/labor";
import { deleteMarkup, saveMarkup } from "@/actions/markup";
import { deleteOil, saveOil } from "@/actions/oil";
import { deletePart, savePart } from "@/actions/parts";
import { deletePartsOrder, savePartsOrder } from "@/actions/parts-order";
import { deletePhone, savePhone } from "@/actions/phone";
import { deleteSubEstimate, saveSubEstimate } from "@/actions/sub-estimate";
import IncomeForm from "@/app/(loggedin)/income/income-form";
import OrderForm from "@/app/(loggedin)/parts-order/order-form";
import AddressForm from "@/app/(loggedin)/ui/address-form";
import AdminForm from "@/app/(loggedin)/ui/admin-form";
import CarForm from "@/app/(loggedin)/ui/car-form";
import CustomerForm from "@/app/(loggedin)/ui/customer-form";
import EmailForm from "@/app/(loggedin)/ui/email-form";
import EmployeeForm from "@/app/(loggedin)/ui/employee-form";
import EstimateForm from "@/app/(loggedin)/ui/estimate-form";
import LaborForm from "@/app/(loggedin)/ui/labor-form";
import MarkupForm from "@/app/(loggedin)/ui/markup-form";
import OilForm from "@/app/(loggedin)/ui/oil-form";
import PartForm from "@/app/(loggedin)/ui/part-form";
import PhoneForm from "@/app/(loggedin)/ui/phone-form";
import SubForm from "@/app/(loggedin)/ui/sub-form";
import type { Row } from "./fake-api";

type Result = { success: boolean; error: string | null };
export type RecordCase = {
  name: string;
  /** Where the API keeps these, e.g. "phones" for /phones/7. */
  table: string;
  /** A saved record. */
  saved: Row;
  /** New values for every field the form can edit. */
  edited: Row;
  save: (state: never, form: FormData) => Promise<Result>;
  /** Missing for shop settings, which can't be deleted. */
  remove?: (id: number) => Promise<Result>;
  /** The edit form for a saved record, already open where possible. */
  form: (saved: never) => ReactElement;
  /** The form's fields, where they differ from the record's. */
  toFields?: (row: Row) => Row;
};

const control = { open: true, onOpenChange: () => {} };
const line = {
  sub_estimate_id: 4,
  description: "Front pads",
  manufacturer: "Acme",
  part_number: "FP-1",
  quantity: 2,
  cost: 10,
  list: 25,
  price: 20,
};
const editedLine = {
  description: "Rear pads",
  manufacturer: "Bolt",
  part_number: "RP-2",
  quantity: 3,
  cost: 11.5,
  list: 30,
  price: 28.75,
};

// Everything the app can save. A new kind of record only needs an entry here
// to get all the tests in saves.test.ts, deletes.test.ts and forms.test.tsx.
export const records: RecordCase[] = [
  {
    name: "customer",
    table: "customers",
    saved: { id: 7, first_name: "Sam", last_name: "Sample", notes: "Fleet" },
    edited: { first_name: "Pat", last_name: "Person", notes: "Retail" },
    save: saveCustomer,
    remove: deleteCustomer,
    form: (saved) => <CustomerForm customer={saved} />,
  },
  {
    name: "vehicle",
    table: "cars",
    saved: {
      id: 7,
      customer_id: 3,
      year: 2018,
      make: "Ford",
      car_model: "Escape",
      engine: "1.5L",
      vin: "TESTVIN1",
      license: "ABC123",
      fleet_number: "F-9",
      color: "Blue",
      notes: "Tow hitch",
    },
    edited: {
      year: 2020,
      make: "Honda",
      car_model: "Civic",
      engine: "2.0L",
      vin: "TESTVIN2",
      license: "XYZ789",
      fleet_number: "F-10",
      color: "Red",
      notes: "Roof rack",
    },
    save: saveCar,
    remove: (id) => deleteCar(id, 3),
    form: (saved) => <CarForm car={saved} customer_id={3} />,
  },
  {
    name: "phone",
    table: "phones",
    saved: { id: 7, customer_id: 3, number: "555-0100", type: "home" },
    edited: { number: "555-0199", type: "work" },
    save: savePhone,
    remove: (id) => deletePhone(id, 3),
    form: (saved) => <PhoneForm phone={saved} customer_id={3} control={control} />,
  },
  {
    name: "email",
    table: "emails",
    saved: { id: 7, customer_id: 3, address: "sam@example.com", type: "home" },
    edited: { address: "pat@example.com", type: "work" },
    save: saveEmail,
    remove: (id) => deleteEmail(id, 3),
    form: (saved) => <EmailForm email={saved} customer_id={3} control={control} />,
  },
  {
    name: "address",
    table: "addresses",
    saved: {
      id: 7,
      customer_id: 3,
      street: "1 Test St",
      city: "Testville",
      state: "TX",
      zip_code: "00000",
    },
    edited: { street: "2 Test St", city: "Sampleton", state: "OK", zip_code: "11111" },
    save: saveAddress,
    remove: (id) => deleteAddress(id, 3),
    form: (saved) => (
      <AddressForm address={saved} customer_id={3} control={control} />
    ),
  },
  {
    name: "estimate",
    table: "estimates",
    saved: {
      id: 7,
      car_id: 5,
      employee_id: 2,
      date: "2026-03-14",
      hours: 1.5,
      mileage: 85000,
      estimate_type: "estimate",
      public_notes: "Call first",
      private_notes: "Slow payer",
    },
    edited: {
      employee_id: 6,
      date: "2026-03-20",
      hours: 2.25,
      mileage: 85100,
      estimate_type: "repair_order",
      public_notes: "Ready Friday",
      private_notes: "Paid",
    },
    save: saveEstimate,
    remove: (id) => deleteEstimate(id, 5),
    form: (saved) => <EstimateForm estimate={saved} car_id={5} employees={[]} />,
  },
  {
    name: "service",
    table: "sub-estimates",
    saved: { id: 7, estimate_id: 5, description: "Brakes", is_active: false },
    edited: { description: "Brakes and rotors" },
    save: saveSubEstimate,
    remove: (id) => deleteSubEstimate(id, 5),
    form: (saved) => <SubForm sub={saved} estimate_id={5} control={control} />,
  },
  {
    name: "labor",
    table: "labor",
    saved: {
      id: 7,
      sub_estimate_id: 4,
      description: "Replace pads",
      hours: 1.5,
      rate: 120,
      price: 175,
    },
    edited: { description: "Replace rotors", hours: 2, rate: 125, price: 250 },
    save: saveLabor,
    remove: (id) => deleteLabor(id, 4),
    form: (saved) => <LaborForm labor={saved} sub_id={4} control={control} />,
  },
  {
    name: "part",
    table: "parts",
    saved: { id: 7, ...line },
    edited: editedLine,
    save: savePart,
    remove: (id) => deletePart(id, 4),
    form: (saved) => <PartForm part={saved} sub_id={4} control={control} />,
  },
  {
    name: "oil",
    table: "oil",
    saved: { id: 7, ...line },
    edited: editedLine,
    save: saveOil,
    remove: (id) => deleteOil(id, 4),
    form: (saved) => <OilForm oil={saved} sub_id={4} control={control} />,
  },
  {
    name: "markup",
    table: "markups",
    saved: { id: 7, amount: 5, markup_factor: 2.5 },
    edited: { amount: 10, markup_factor: 2.25 },
    save: saveMarkup,
    remove: deleteMarkup,
    form: (saved) => <MarkupForm markup={saved} />,
  },
  {
    name: "shop settings",
    table: "admin",
    // A 0 used to show as blank, which stopped the form from saving.
    saved: {
      id: 7,
      tax_rate: 8.25,
      labor_rate: 120,
      shop_fees_percent: 0,
      shop_fees_limit: 40,
      daily_capacity_hours: 24,
    },
    edited: {
      tax_rate: 8.5,
      labor_rate: 125,
      shop_fees_percent: 5,
      shop_fees_limit: 0,
      daily_capacity_hours: 16.5,
    },
    save: saveAdmin,
    form: (saved) => <AdminForm admin={saved} />,
  },
  {
    name: "employee",
    table: "employees",
    saved: { id: 7, customer_id: 3, title: "Tech", salary: 52000 },
    edited: { customer_id: 4, title: "Lead tech", salary: 60000 },
    save: saveEmployee,
    remove: deleteEmployee,
    form: (saved) => <EmployeeForm employee={saved} />,
  },
  {
    name: "income entry",
    table: "income",
    saved: {
      id: 7,
      date: "2026-03-14",
      payee: "Parts store",
      description: "Filters",
      payment_type: "cash",
      amount: -42.5,
    },
    edited: {
      date: "2026-03-15",
      payee: "Sam Sample",
      description: "Deposit",
      payment_type: "check",
      amount: 100,
    },
    save: saveIncome,
    remove: deleteIncome,
    form: (saved) => (
      <IncomeForm
        entry={saved}
        defaultDate='2026-03-01'
        paymentTypes={[]}
        control={control}
      />
    ),
    // The form has a money in/out switch; the record has a signed amount.
    toFields: (row) => ({
      ...row,
      direction: Number(row.amount) < 0 ? "out" : "in",
      amount: Math.abs(Number(row.amount)),
    }),
  },
  {
    name: "parts order",
    table: "parts_order",
    saved: { id: 7, mfr_no: "M-1", part_no: "B1", description: "Bulb", price: 3.5 },
    edited: { mfr_no: "M-2", part_no: "B2", description: "Fuse", price: 4 },
    save: savePartsOrder,
    remove: deletePartsOrder,
    form: (saved) => <OrderForm order={saved} />,
  },
];

/** What the form would send for this record. */
export function formFor(record: RecordCase, row: Row) {
  const form = new FormData();
  for (const [name, value] of Object.entries(record.toFields?.(row) ?? row)) {
    form.set(name, String(value));
  }
  return form;
}

export const save = (record: RecordCase, row: Row) =>
  record.save({ success: false, error: null } as never, formFor(record, row));
