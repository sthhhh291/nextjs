// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it } from "vitest";
import CustomersPage from "@/app/(loggedin)/customers/(search)/page";
import { RecentList } from "@/app/(loggedin)/ui/recently-opened";
import { RecentUpdater, RememberOpened } from "@/components/recent-records";
import { MAX_RECENT, parseRecent, savedRecent, saveRecent } from "@/lib/recent";
import { fakeApi } from "./fake-api";
import { records } from "./records";
import { router } from "./setup";

const clear = () => {
  for (const kind of ["customers", "cars", "estimates"]) {
    document.cookie = `recent_${kind}=; path=/; max-age=0`;
  }
};
beforeEach(clear);
afterEach(cleanup);

const row = (name: string) => ({ ...records.find((r) => r.name === name)!.saved });

it("reads only real ids, once each", () => {
  expect(parseRecent("12.7.12.x.-3.0.1e999..4.5")).toEqual([12, 7, 4, 5]);
  expect(parseRecent(undefined)).toEqual([]);
});

it("keeps the newest first, without repeats or mixing kinds", () => {
  for (let id = 1; id <= MAX_RECENT + 2; id++) saveRecent("cars", id);
  render(<RememberOpened kind='cars' id={5} />);
  expect(savedRecent("cars")).toEqual([5, 8, 7, 6, 4, 3]);
  expect(savedRecent("customers")).toEqual([]);
});

it("loads the page again only when more was opened since", () => {
  saveRecent("cars", 1);
  render(<RecentUpdater kind='cars' ids={[1]} />);
  expect(router.refresh).not.toHaveBeenCalled();
  saveRecent("cars", 2);
  render(<RecentUpdater kind='cars' ids={[1]} />);
  expect(router.refresh).toHaveBeenCalledTimes(1);
});

it("shows the records in order, leaving out deleted ones", async () => {
  const customer = row("customer");
  fakeApi.tables.customers = [
    { ...customer, id: 1, first_name: "Ann", last_name: "One" },
    { ...customer, id: 2, first_name: "Bob", last_name: "Two" },
  ];
  render(await RecentList({ kind: "customers", ids: [2, 99, 1] }));
  expect(
    screen.getAllByRole("button").map((a) => [a.textContent, a.getAttribute("href")]),
  ).toEqual([
    ["Bob Two", "/customers/2"],
    ["Ann One", "/customers/1"],
  ]);
});

it("says whose vehicle an estimate is for", async () => {
  fakeApi.tables.customers = [
    { ...row("customer"), id: 3, first_name: "Ann", last_name: "One" },
  ];
  fakeApi.tables.cars = [{ ...row("vehicle"), id: 5, customer_id: 3 }];
  fakeApi.tables.estimates = [{ ...row("estimate"), id: 7, car_id: 5 }];
  const { unmount } = render(
    await RecentList({ kind: "estimates", ids: [7] }),
  );
  const link = screen.getByRole("button");
  expect(link.getAttribute("href")).toBe("/estimates/7");
  expect(link.textContent).toMatch(/Ann One/);
  expect(link.textContent).toMatch(/Estimate/);
  unmount();
  render(await RecentList({ kind: "cars", ids: [5] }));
  expect(screen.getByRole("button").textContent).toMatch(/Ann One/);
});

it("shows nothing when the records can't be loaded", async () => {
  fakeApi.readsFail = true;
  expect(await RecentList({ kind: "cars", ids: [5] })).toBeNull();
});

it("says how to search when nothing has been opened", async () => {
  render(await CustomersPage({ searchParams: Promise.resolve({}) }));
  expect(screen.getByText("Search by name or customer ID.")).toBeTruthy();
});
