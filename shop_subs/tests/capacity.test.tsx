// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  clearCapacity,
  getCapacity,
  getNormalCapacity,
  saveCapacity,
} from "@/actions/capacity";
import CapacityForm from "@/app/(loggedin)/schedule/capacity-form";
import { weekOf, workWeekOf } from "@/lib/capacity";
import { getWeekCapacity } from "@/lib/week-capacity";
import { fakeApi } from "./fake-api";

afterEach(cleanup);
beforeEach(() => {
  fakeApi.tables.capacity = [{ date: null, hours: 24, note: null }];
});

const TUESDAY = "2026-12-29";
const hoursIn = async (start: string, end: string) =>
  (await getCapacity(start, end)).map(({ hours }) => hours);

it("finds the week a day is in, Sunday to Saturday", () => {
  for (const day of ["2026-12-27", TUESDAY, "2027-01-02"]) {
    expect(weekOf(day)).toEqual({ start: "2026-12-27", end: "2027-01-02" });
    expect(workWeekOf(day)).toEqual({ start: "2026-12-28", end: "2027-01-01" });
  }
});

describe("saving capacity", () => {
  it("changes only the days asked for, and puts them back", async () => {
    const days = workWeekOf(TUESDAY);
    expect(await saveCapacity({ hours: 12, days, note: " Vacation " })).toEqual({
      error: null,
    });
    expect(await hoursIn("2026-12-27", "2027-01-02")).toEqual([
      24, 12, 12, 12, 12, 12, 24,
    ]);
    const capacityOn = await getWeekCapacity(TUESDAY);
    expect(capacityOn(TUESDAY)).toEqual({ hours: 12, isOwn: true, note: "Vacation" });
    expect(capacityOn("2026-12-27")).toEqual({ hours: 24, isOwn: false, note: null });

    const wednesday = { start: "2026-12-30", end: "2026-12-30" };
    expect(await clearCapacity(wednesday)).toEqual({ error: null });
    expect(await hoursIn("2026-12-29", "2026-12-31")).toEqual([12, 24, 12]);
  });

  it("changes a normal day without touching days with their own hours", async () => {
    await saveCapacity({ hours: 0, days: { start: TUESDAY, end: TUESDAY } });
    await saveCapacity({ hours: 30, days: null });
    expect(await getNormalCapacity()).toBe(30);
    expect(await hoursIn("2026-12-28", "2026-12-29")).toEqual([30, 0]);
  });

  it("says why it couldn't", async () => {
    const days = { start: TUESDAY, end: TUESDAY };
    expect((await saveCapacity({ hours: 1000, days })).error).toMatch(/0 to 999.99/);
    expect((await saveCapacity({ hours: NaN, days })).error).toMatch(/0 to 999.99/);
    const backwards = { start: TUESDAY, end: "2026-12-01" };
    expect((await saveCapacity({ hours: 8, days: backwards })).error).toMatch(/before/);
    expect((await clearCapacity(backwards)).error).toMatch(/before/);
    const long = { start: "2026-01-01", end: "2027-01-02" };
    expect((await saveCapacity({ hours: 8, days: long })).error).toMatch(/year/);
    const blank = { start: "", end: "" };
    expect((await saveCapacity({ hours: 8, days: blank })).error).toMatch(/Choose/);
    expect(fakeApi.writes).toEqual([]);
    fakeApi.refuseNext(403, "Admins only");
    expect((await saveCapacity({ hours: 8, days })).error).toMatch(/Admins only/);
  });
});

it("still shows the schedule when capacity isn't set or can't be loaded", async () => {
  fakeApi.tables.capacity = [];
  expect(await getNormalCapacity()).toBeNull();
  fakeApi.readsFail = true;
  expect((await getWeekCapacity(TUESDAY))(TUESDAY)).toEqual({
    hours: null,
    isOwn: false,
    note: null,
  });
});

describe("the capacity form", () => {
  const open = (own: boolean) => {
    render(
      <CapacityForm
        day={TUESDAY}
        current={{ hours: own ? 8 : 24, isOwn: own, note: own ? "Vacation" : null }}
        normalHours={24}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Edit capacity" }));
  };

  it("sets this day's hours and note", async () => {
    open(false);
    const hours = await screen.findByLabelText<HTMLInputElement>("Hours per day");
    expect(hours.value).toBe("24");
    expect(screen.queryByRole("button", { name: "Use normal hours" })).toBeNull();
    fireEvent.change(hours, { target: { value: "16" } });
    fireEvent.change(screen.getByLabelText(/Note/), { target: { value: "Sam off" } });
    fireEvent.submit(hours.form!);
    await waitFor(() => expect(fakeApi.writes).toHaveLength(1));
    expect(fakeApi.writes[0].body).toEqual({
      start_date: TUESDAY,
      end_date: TUESDAY,
      hours: 16,
      note: "Sam off",
    });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("offers the normal hours for a day with its own", async () => {
    open(true);
    fireEvent.click(await screen.findByRole("button", { name: "Use normal hours" }));
    await waitFor(() => expect(fakeApi.writes[0]?.method).toBe("DELETE"));
  });

  it("stays open with what was typed when the save fails", async () => {
    open(false);
    const hours = await screen.findByLabelText<HTMLInputElement>("Hours per day");
    fireEvent.change(hours, { target: { value: "16" } });
    fakeApi.goOffline();
    fireEvent.submit(hours.form!);
    expect((await screen.findByRole("alert")).textContent).toMatch(/reach the server/);
    expect(hours.value).toBe("16");
  });
});
