// @vitest-environment jsdom
import { screen } from "@testing-library/react";
import { prerender } from "react-dom/static";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import CarPage from "@/app/(loggedin)/cars/[id]/page";
import { fakeApi } from "./fake-api";
import { records } from "./records";

const saved = (name: string) => records.find((r) => r.name === name)!.saved;
const order = (year: number, count: number, grand_total: number) => ({
  year,
  estimate_type: "repair_order",
  count,
  grand_total,
});

beforeEach(() => {
  fakeApi.tables = {
    cars: [{ ...saved("vehicle"), id: 7, customer_id: 3 }],
    customers: [{ ...saved("customer"), id: 3 }],
    "cars/7/estimates": [],
    "cars/7/totals": [],
    "customers/3/phones": [],
    "customers/3/emails": [],
  };
});
afterEach(() => {
  document.body.innerHTML = "";
});

// Rendered the way the server does it. Without the size, large parts come
// separately, for the browser to put in place.
async function open(signal?: AbortSignal) {
  const page = await CarPage({
    params: Promise.resolve({ id: "7" }),
    searchParams: Promise.resolve({}),
  });
  const { prelude } = await prerender(page, {
    progressiveChunkSize: Infinity,
    signal,
    onError: () => {},
  });
  document.body.innerHTML = await new Response(prelude).text();
}
const card = () =>
  screen.getByText("Totals by year").closest<HTMLElement>("[data-slot=card]")!;
const rows = () =>
  [...card().querySelectorAll("tr")].map((row) =>
    [...row.children].map((cell) => cell.textContent),
  );

it("shows the last five years with work, and everything in the total", async () => {
  fakeApi.tables["cars/7/totals"] = [
    { ...order(2026, 9, 9999), estimate_type: "estimate" },
    order(2026, 4, 1830.1),
    order(2025, 2, 640.2),
    order(2023, 1, 215),
    order(2020, 1, 10),
    order(2019, 1, 20),
    order(2015, 2, 100),
    order(2012, 3, 200),
  ];
  await open();
  expect(rows()).toEqual([
    ["Year", "Repair orders", "Total"],
    ["2026", "4", "$1,830.10"],
    ["2025", "2", "$640.20"],
    ["2023", "1", "$215.00"],
    ["2020", "1", "$10.00"],
    ["2019", "1", "$20.00"],
    ["Earlier", "5", "$300.00"],
    ["All time", "14", "$3,015.30"],
  ]);
});

it("leaves out 'Earlier' when there's nothing older", async () => {
  fakeApi.tables["cars/7/totals"] = [order(2026, 1, 50)];
  await open();
  expect(rows().map(([label]) => label)).toEqual(["Year", "2026", "All time"]);
});

it("says when there are no repair orders", async () => {
  await open();
  expect(card().textContent).toMatch(/No repair orders yet/);
});

const totalsAnswer = (answer: () => Promise<Response>) => {
  const { fetch } = fakeApi;
  vi.stubGlobal("fetch", async (url: unknown, init?: RequestInit) =>
    String(url).endsWith("/cars/7/totals") ? answer() : fetch(url, init),
  );
};

it("still opens when the totals can't be loaded", async () => {
  totalsAnswer(async () => new Response("{}", { status: 404 }));
  await open();
  expect(card().textContent).toMatch(/Couldn't load the totals/);
  expect(screen.getByText("History")).toBeTruthy();
});

it("doesn't hold up the page while the totals load", async () => {
  totalsAnswer(() => new Promise(() => {}));
  await open(AbortSignal.timeout(200));
  expect(card().textContent).toMatch(/Loading/);
  expect(screen.getByText("No estimates yet.")).toBeTruthy();
});
