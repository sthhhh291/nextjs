export type Customer = {
  id: number;
  first_name: string;
  last_name: string;
  notes: string;
  phones: Phone[];
  emails: Email[];
  addresses: Address[];
};

export type Phone = {
  id: number;
  customer_id: number;
  number: string;
  type: string;
};

export type Email = {
  id: number;
  customer_id: number;
  address: string;
  type: string;
};

export type Address = {
  id: number;
  customer_id: number;
  street: string;
  city: string;
  state: string;
  zip_code: string;
};

export type Car = {
  id: number;
  customer_id: number;
  year: number;
  make: string;
  car_model: string;
  engine: string;
  vin: string;
  license: string;
  fleet_number: string;
  color: string;
  notes: string;
};

export type CarCustomer = {
  id: number;
  customer_id: number;
  customer: string;
  car: string;
};

export type Estimate = {
  id: number;
  car_id: number;
  employee_id: number;
  date: string;
  hours: number;
  mileage: number;
  estimate_type: string;
  /** Shown to the customer, including on the printed estimate. */
  public_notes?: string | null;
  /** Shop-only notes; never printed. */
  private_notes?: string | null;
};

/** An estimate in search results, with its customer and vehicle names. */
export type EstimateListItem = Omit<Estimate, "car_id" | "employee_id"> & {
  car_id: number | null;
  employee_id: number | null;
  customer_id?: number | null;
  customer?: string | null;
  car?: string | null;
};

/** An estimate in a customer's history, with what the customer is charged. */
export type CustomerEstimate = Estimate & {
  car: string | null;
  grand_total: number;
};

/** A vehicle's estimates of one type added up over a period. */
export type CarTotals = {
  car_id: number;
  estimate_type: string;
  count: number;
  grand_total: number;
};

/** A vehicle's estimates of one type added up over a calendar year. */
export type YearTotals = {
  year: number;
  estimate_type: string;
  count: number;
  grand_total: number;
};

export type Sub_estimate = {
  id: number;
  estimate_id: number;
  description: string;
  /** False when the job is hidden from the printed estimate. */
  is_active?: boolean;
  labor?: Labor[];
  parts?: Part[];
  oil?: Part[];
  totals?: Totals;
};

export type Labor = {
  id: number;
  sub_estimate_id: number;
  description: string;
  hours: number;
  rate: number;
  price: number;
};

export type Part = {
  // works on oil too
  id: number;
  sub_estimate_id: number;
  manufacturer: string;
  part_number: string;
  description: string;
  quantity: number;
  cost: number;
  list: number;
  price: number;
};

export type Totals = {
  estimate_id: number;
  sub_estimate_id: number;
  employee_id: number;
  date: string;
  labor_total: number;
  parts_total: number;
  oil_total: number;
  sub_total: number;
  tax: number;
  shop_fees: number;
  grand_total: number;
  cost_total: number;
  parts_margin: number;
  margin: number;
};

export type Income = {
  id: number;
  description: string;
  payee: string;
  date: string;
  payment_type: string;
  /** Money in is positive, money out is negative. */
  amount: number;
};

export type PartsOrder = {
  id: number;
  description: string;
  mfr_no: string;
  part_no: string;
  price: number;
};

export type Employee = {
  id: number;
  customer_id: number;
  first_name: string;
  last_name: string;
  title: string;
  /** null unless the signed-in user is an admin. */
  salary: number | null;
};

export type User = {
  id: number;
  username: string;
  is_admin: boolean;
  is_active: boolean;
};

export type Admin = {
  id: number;
  tax_rate: number;
  labor_rate: number;
  shop_fees_percent: number;
  shop_fees_limit: number;
  /** Productive hours on a normal day; null until someone sets it. */
  daily_capacity_hours?: number | null;
};

export type Markup = {
  id: number;
  amount: number;
  markup_factor: number;
};
