import { revalidatePath } from "next/cache";
import { describe, expect, it } from "vitest";
import { contract, fakeApi } from "./fake-api";
import { records, save } from "./records";

const OFFLINE = "Couldn't reach the server. Try again in a minute.";

describe.each(records)("saving a $name", (record) => {
  const { table, saved, edited } = record;
  const { id, ...fields } = saved;
  // Another record, to prove that only the right one changes.
  const other = { ...saved, id: 8 };
  const hasOthers = table !== "admin";
  const load = () => {
    fakeApi.tables[table] = hasOthers ? [{ ...saved }, { ...other }] : [{ ...saved }];
  };

  it("adds a new one with every field", async () => {
    // Adding a customer goes on to their page, which Next.js does by throwing.
    const result = await save(record, fields).catch((error: Error) => {
      if (error.message !== "REDIRECT /customers/100") throw error;
      return { success: true, error: null };
    });
    expect(result).toMatchObject({ success: true, error: null });
    // The add form for a service has no print setting; the API picks it.
    const expected = { ...fields };
    delete expected.is_active;
    expect(fakeApi.tables[table]).toHaveLength(1);
    expect(fakeApi.tables[table][0]).toMatchObject({ id: 100, ...expected });
  });

  it("saves a change to every field, and only on that record", async () => {
    load();
    const result = await save(record, { ...saved, ...edited });
    expect(result).toMatchObject({ success: true, error: null });
    expect(fakeApi.tables[table][0]).toEqual({ ...saved, ...edited });
    if (hasOthers) expect(fakeApi.tables[table][1]).toEqual(other);
    expect(revalidatePath).toHaveBeenCalled();
  });

  it("tests a change to every field the API can edit", () => {
    const editable = Object.keys(contract[`PUT /${table}${hasOthers ? "/{id}" : ""}`]);
    // Set elsewhere: the owner and the print switch have their own buttons.
    const elsewhere = ["car_id", "is_active"];
    expect(Object.keys(edited).sort()).toEqual(
      editable.filter((name) => !elsewhere.includes(name)).sort(),
    );
  });

  it("gives the API's reason when it refuses", async () => {
    load();
    fakeApi.refuseNext(409, "Already exists");
    const result = await save(record, { ...saved, ...edited });
    expect(result).toMatchObject({
      success: false,
      error: "Could not save (409): Already exists",
    });
    expect(fakeApi.tables[table][0]).toEqual(saved);
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("says so when the API can't be reached", async () => {
    load();
    fakeApi.goOffline();
    expect(await save(record, { id, ...fields })).toMatchObject({
      success: false,
      error: OFFLINE,
    });
  });

  it("asks to sign in again when the session has ended", async () => {
    load();
    fakeApi.signedIn = false;
    expect(await save(record, { ...saved, ...edited })).toMatchObject({
      success: false,
      error: "Please sign in again.",
    });
    expect(fakeApi.tables[table][0]).toEqual(saved);
  });
});

const byName = (name: string) => records.find((record) => record.name === name)!;

describe("mistakes caught before sending", () => {
  it.each([
    ["customer", { first_name: " ", last_name: "" }, "Enter a name."],
    ["vehicle", { year: "" }, "Enter the year, such as 2019."],
    ["phone", { number: " " }, "Enter a phone number."],
    ["email", { address: "nope" }, "Enter an email address, such as name@example.com."],
    ["address", { street: "", city: "", state: "", zip_code: "" }, "Enter an address."],
    ["estimate", { date: "" }, "Pick a date."],
    ["estimate", { employee_id: "" }, "Choose an employee."],
    ["estimate", { hours: "two" }, "Enter the hours as a number, such as 1.5."],
    ["estimate", { mileage: "85.5" }, "Enter the mileage as a whole number, such as 85000."],
    ["markup", { amount: "" }, "Enter the amount as a number, 0 or more."],
    ["markup", { markup_factor: "0" }, "Enter a markup factor greater than 0, such as 1.5."],
    ["shop settings", { labor_rate: "abc" }, "Enter the labor rate as a number, 0 or more."],
    ["employee", { title: "" }, "Enter a title."],
    ["income entry", { payee: "" }, "Enter who was paid."],
    ["parts order", { price: "" }, "Enter a price, such as 24.99."],
  ])("%s with %o", async (name, change, error) => {
    const record = byName(name);
    // Changed after the form is built, as if typed into its boxes.
    const typed = { ...record, toFields: (row: object) => ({
      ...(record.toFields?.(record.saved) ?? row), ...change,
    }) };
    expect(await save(typed, record.saved)).toMatchObject({ success: false, error });
    expect(fakeApi.writes).toEqual([]);
  });

  it("needs a vehicle for a new estimate", async () => {
    const { saved } = byName("estimate");
    const result = await save(byName("estimate"), { ...saved, id: "", car_id: "" });
    expect(result).toMatchObject({ success: false, error: "Choose a vehicle." });
    expect(fakeApi.writes).toEqual([]);
  });
});

describe("numbers as people type them", () => {
  it.each([
    ["shop settings", { tax_rate: "8.25%", labor_rate: "$1,125.50" }, { tax_rate: 8.25, labor_rate: 1125.5 }],
    ["estimate", { mileage: "85,000" }, { mileage: 85000 }],
    ["employee", { salary: "$52,000" }, { salary: 52000 }],
    ["parts order", { price: "$1,200.50" }, { price: 1200.5 }],
  ])("%s with %o", async (name, typed, stored) => {
    const record = byName(name);
    fakeApi.tables[record.table] = [{ ...record.saved }];
    expect(await save(record, { ...record.saved, ...typed })).toMatchObject({
      success: true,
    });
    expect(fakeApi.tables[record.table][0]).toMatchObject(stored);
  });
});

// The API hides salaries from non-admins, so their form has a blank box.
it("keeps an employee's salary when the box is blank", async () => {
  const record = byName("employee");
  fakeApi.tables.employees = [{ ...record.saved }];
  const result = await save(record, { ...record.saved, title: "Lead", salary: "" });
  expect(result).toMatchObject({ success: true });
  expect(fakeApi.tables.employees[0]).toEqual({ ...record.saved, title: "Lead" });
});
