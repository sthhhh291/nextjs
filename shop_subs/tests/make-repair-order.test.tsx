// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it } from "vitest";
import { setEstimateType } from "@/actions/estimate";
import MakeRepairOrder from "@/app/(loggedin)/ui/make-repair-order";
import { SIGN_IN_AGAIN } from "@/lib/sign-in";
import type { Estimate } from "@/types";
import { contract, fakeApi } from "./fake-api";
import { records } from "./records";

const saved = {
  ...records.find((r) => r.name === "estimate")!.saved,
  date: "2026-03-14T05:00:00.000Z",
} as unknown as Estimate;

beforeEach(() => {
  fakeApi.tables.estimates = [{ ...saved }, { ...saved, id: 8 }];
});
afterEach(cleanup);

const button = (name: string) => screen.queryByRole("button", { name });

it("changes only the type, on only that estimate", async () => {
  expect(await setEstimateType(7, "repair_order")).toEqual({ error: null });
  expect(fakeApi.tables.estimates).toEqual([
    // The same calendar day, sent the way the edit form sends it.
    { ...saved, date: "2026-03-14", estimate_type: "repair_order" },
    { ...saved, id: 8 },
  ]);
  // Every field is sent, in case the API clears what it isn't given.
  expect(Object.keys(fakeApi.writes[0].body!).sort()).toEqual(
    Object.keys(contract["PUT /estimates/{id}"]).sort(),
  );
});

it("keeps changes made since the page was opened", async () => {
  fakeApi.tables.estimates[0].hours = 4;
  await setEstimateType(7, "repair_order");
  expect(fakeApi.tables.estimates[0].hours).toBe(4);
});

it("makes a repair order in one click and can undo it", async () => {
  const { rerender } = render(<MakeRepairOrder estimate={saved} />);
  fireEvent.click(button("Make repair order")!);
  await screen.findByRole("button", { name: "Make repair order" });
  // Next.js sends the page the saved estimate.
  rerender(
    <MakeRepairOrder estimate={{ ...saved, estimate_type: "repair_order" }} />,
  );
  expect(screen.getByRole("status").textContent).toMatch(/Now a repair order/);
  fireEvent.click(button("Undo")!);
  await screen.findByRole("status");
  await expect
    .poll(() => fakeApi.tables.estimates[0].estimate_type)
    .toBe("estimate");
});

it("isn't offered on a repair order", () => {
  render(
    <MakeRepairOrder estimate={{ ...saved, estimate_type: "repair_order" }} />,
  );
  expect(screen.queryByRole("button")).toBeNull();
});

it("says why it couldn't be changed", async () => {
  render(<MakeRepairOrder estimate={saved} />);
  fakeApi.refuseNext(409, "Locked");
  fireEvent.click(button("Make repair order")!);
  expect((await screen.findByRole("alert")).textContent).toMatch(/Locked/);
  // The error can show just before "Saving..." goes away, so wait for it.
  await screen.findByRole("button", { name: "Make repair order" });

  fakeApi.signedIn = false;
  expect((await setEstimateType(7, "repair_order")).error).toBe(SIGN_IN_AGAIN);
  fakeApi.signedIn = true;
  fakeApi.tables.estimates = [];
  expect((await setEstimateType(7, "repair_order")).error).toMatch(/no longer/);
});
