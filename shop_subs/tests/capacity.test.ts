import { describe, expect, it } from "vitest";
import { saveCapacity } from "@/actions/capacity";
import { capacityFor, parseDayCapacities } from "@/lib/capacity";
import { getCapacitySettings } from "@/lib/capacity-settings";
import { fakeApi } from "./fake-api";

const settings = {
  id: 1,
  tax_rate: 8.25,
  labor_rate: 120,
  shop_fees_percent: 0,
  shop_fees_limit: 40,
  daily_capacity_hours: null,
};

describe("the hours for every day", () => {
  it("are saved in the shop settings, leaving the rest alone", async () => {
    fakeApi.tables.admin = [{ ...settings }];
    expect(await saveCapacity({ scope: "default", hours: 16.5 })).toEqual({
      error: null,
    });
    expect(fakeApi.tables.admin).toEqual([
      { ...settings, daily_capacity_hours: 16.5 },
    ]);
    // Everything is sent, in case the API clears what it isn't given.
    const { id, ...fields } = settings;
    expect(id).toBe(1);
    expect(fakeApi.writes[0].body).toEqual({
      ...fields,
      daily_capacity_hours: 16.5,
    });
    expect((await getCapacitySettings()).default).toBe(16.5);
  });

  it("say why they couldn't be saved", async () => {
    fakeApi.tables.admin = [{ ...settings }];
    fakeApi.refuseNext(403, "Admins only");
    expect((await saveCapacity({ scope: "default", hours: 8 })).error).toMatch(
      /Admins only/,
    );
    expect((await saveCapacity({ scope: "default", hours: 1000 })).error).toMatch(
      /0 to 999.99/,
    );
    fakeApi.tables.admin = [];
    fakeApi.writes = [];
    await saveCapacity({ scope: "default", hours: 8 });
    expect(fakeApi.writes).toEqual([]);
  });

  it("don't stop the schedule when they can't be loaded", async () => {
    fakeApi.signedIn = false;
    expect(await getCapacitySettings()).toEqual({ default: null, days: {} });
  });
});

it("uses a day's own hours over the shop's, and ignores a broken cookie", () => {
  const days = parseDayCapacities('{"default":9,"days":{"2026-12-11":6,"x":1}}');
  expect(days).toEqual({ "2026-12-11": 6 });
  expect(capacityFor({ default: 24, days }, "2026-12-11").hours).toBe(6);
  expect(capacityFor({ default: 24, days }, "2026-12-12").hours).toBe(24);
  expect(parseDayCapacities("not json")).toEqual({});
});
