// @vitest-environment jsdom
import { screen, within } from "@testing-library/react";
import { prerender } from "react-dom/static";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import CustomerPage from "@/app/(loggedin)/customers/[id]/page";
import { fakeApi } from "./fake-api";
import { records } from "./records";

const saved = (name: string) => records.find((r) => r.name === name)!.saved;
const truck = { ...saved("vehicle"), id: 7, customer_id: 3, year: 2018, make: "Ford", car_model: "Escape", fleet_number: "12" };
const van = { ...truck, id: 8, year: 2021, make: "Ram", car_model: "ProMaster", fleet_number: "" };
const work = { ...saved("estimate"), car: "2018 Ford Escape 1.5L VIN", car_id: 7 };

beforeEach(() => {
  // An evening in Illinois, when it's already tomorrow in UTC.
  vi.useFakeTimers({ now: new Date("2027-01-02T03:00:00Z"), toFake: ["Date"] });
  fakeApi.tables = {
    customers: [{ ...saved("customer"), id: 3 }],
    "customers/3/phones": [],
    "customers/3/emails": [],
    "customers/3/addresses": [],
    "customers/3/cars": [truck, van],
    "customers/3/estimates": [],
    "customers/3/totals": [],
  };
});
afterEach(() => {
  document.body.innerHTML = "";
  vi.useRealTimers();
});

// Otherwise large parts come separately, for the browser to put in place.
const inOnePiece = { progressiveChunkSize: Infinity };

// Rendered the way the server does it, with every part loaded.
const open = async () => {
  const page = await CustomerPage({ params: Promise.resolve({ id: "3" }) });
  const { prelude } = await prerender(page, inOnePiece);
  document.body.innerHTML = await new Response(prelude).text();
};
const card = (title: string) =>
  screen.getByText(title).closest<HTMLElement>("[data-slot=card]")!;
const links = (title: string) =>
  within(card(title))
    .queryAllByRole("link")
    .map((a) => [a.getAttribute("href"), a.textContent]);

it("lists the newest work with its vehicle and total", async () => {
  fakeApi.tables["customers/3/estimates"] = [
    { ...work, id: 21, date: "2026-12-31T06:00:00.000Z", estimate_type: "repair_order", grand_total: 1234.5 },
    { ...work, id: 20, date: "2026-12-01", estimate_type: "estimate", grand_total: 0, car_id: 8 },
  ];
  await open();
  expect(links("Recent work")).toEqual([
    ["/estimates/21", "Unit 12 · 2018 Ford EscapeRepair orderDecember 31, 2026 · #21$1,234.50"],
    ["/estimates/20", "2021 Ram ProMasterEstimateDecember 1, 2026 · #20$0.00"],
  ]);
  const asked = fakeApi.reads.find((url) => url.pathname === "/customers/3/estimates");
  expect(asked?.search).toBe("?limit=10");
});

it("adds up the last 12 months of repair orders, highest first", async () => {
  fakeApi.tables["customers/3/totals"] = [
    { car_id: 7, estimate_type: "estimate", count: 4, grand_total: 9000 },
    { car_id: 7, estimate_type: "repair_order", count: 1, grand_total: 100.1 },
    { car_id: 8, estimate_type: "repair_order", count: 2, grand_total: 200.2 },
  ];
  await open();
  const title = "Last 12 months by vehicle";
  expect(links(title)).toEqual([
    ["/cars/8", "2021 Ram ProMaster2 repair orders$200.20"],
    ["/cars/7", "Unit 12 · 2018 Ford Escape1 repair order$100.10"],
  ]);
  expect(card(title).textContent).toMatch(/since January 2, 2026/);
  expect(card(title).textContent).toMatch(/Total 3 repair orders\$300\.30$/);
  const asked = fakeApi.reads.find((url) => url.pathname === "/customers/3/totals");
  expect(asked?.search).toBe("?begin=2026-01-02&end=2027-01-01");
});

it("says when there's nothing yet", async () => {
  await open();
  expect(card("Recent work").textContent).toMatch(/No estimates yet/);
  expect(card("Last 12 months by vehicle").textContent).toMatch(/No repair orders/);
});

it("still opens when the history can't be loaded", async () => {
  const { fetch } = fakeApi;
  vi.stubGlobal("fetch", async (url: unknown, init?: RequestInit) =>
    /\/customers\/3\/(estimates|totals)/.test(String(url)) ?
      new Response('{"detail":"Not Found"}', { status: 404 })
    : fetch(url, init),
  );
  await open();
  expect(card("Recent work").textContent).toMatch(/Couldn't load/);
  expect(card("Last 12 months by vehicle").textContent).toMatch(/Couldn't load/);
  expect(screen.getByText("2 vehicles", { selector: "[data-slot=card-description]" })).toBeTruthy();
});

it("shows the vehicles first, without waiting for slower parts", async () => {
  const { fetch } = fakeApi;
  const never = new Promise<Response>(() => {});
  vi.stubGlobal("fetch", async (url: unknown, init?: RequestInit) =>
    /\/customers\/3\/(estimates|totals)/.test(String(url)) ?
      never
    : fetch(url, init),
  );
  const page = await CustomerPage({ params: Promise.resolve({ id: "3" }) });
  const stop = new AbortController();
  setTimeout(() => stop.abort(), 200);
  const { prelude } = await prerender(page, { ...inOnePiece, signal: stop.signal, onError: () => {} });
  document.body.innerHTML = await new Response(prelude).text();

  expect(card("Vehicles").textContent).toMatch(/2021 Ram ProMaster/);
  expect(card("Recent work").textContent).toMatch(/Loading/);
  expect(card("Last 12 months by vehicle").textContent).toMatch(/Loading/);
  expect(
    card("Vehicles").compareDocumentPosition(card("Recent work")) &
      Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
});
