import { describe, expect, it } from "vitest";
import CarPage from "@/app/(loggedin)/cars/[id]/page";
import CustomerPage from "@/app/(loggedin)/customers/[id]/page";
import EstimatePage from "@/app/(loggedin)/estimates/[id]/page";
import PrintPage from "@/app/(nonav)/print/[id]/page";
import { updateFleetNumber } from "@/actions/car";
import { fakeApi } from "./fake-api";
import { records } from "./records";

const searchParams = Promise.resolve({});
const pages = [
  { name: "customer", open: (id: string) => CustomerPage({ params: Promise.resolve({ id }) }) },
  { name: "vehicle", open: (id: string) => CarPage({ params: Promise.resolve({ id }), searchParams }) },
  { name: "estimate", open: (id: string) => EstimatePage({ params: Promise.resolve({ id }) }) },
  { name: "printout", open: (id: string) => PrintPage({ params: Promise.resolve({ id }) }) },
];

describe.each(pages)("opening a $name that isn't there", ({ open }) => {
  it.each(["999999", "abc", "0"])("shows the not found page for %s", async (id) => {
    await expect(open(id)).rejects.toThrow("NOT FOUND");
  });

  it("shows the error page, not 'not found', when the API is down", async () => {
    fakeApi.readsFail = true;
    await expect(open("1")).rejects.toThrow("fetch failed");
  });
});

it("doesn't call an estimate missing when only its vehicle is", async () => {
  const estimate = { ...records.find((r) => r.name === "estimate")!.saved };
  fakeApi.tables.estimates = [estimate];
  await expect(
    EstimatePage({ params: Promise.resolve({ id: String(estimate.id) }) }),
  ).rejects.not.toThrow("NOT FOUND");
});

it("says so when a fleet number is saved for a deleted vehicle", async () => {
  const form = new FormData();
  form.set("id", "999999");
  form.set("fleet_number", "12");
  expect(await updateFleetNumber({ error: null, success: false }, form)).toEqual({
    success: false,
    error: "This vehicle no longer exists.",
  });
});
