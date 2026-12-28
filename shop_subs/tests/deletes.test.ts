import { revalidatePath } from "next/cache";
import { describe, expect, it } from "vitest";
import { fakeApi } from "./fake-api";
import { records } from "./records";

const deletable = records.flatMap(({ remove, ...record }) =>
  remove ? [{ ...record, remove }] : [],
);

describe.each(deletable)("deleting a $name", ({ table, saved, remove }) => {
  const other = { ...saved, id: 8 };
  const load = () => {
    fakeApi.tables[table] = [{ ...saved }, { ...other }];
  };

  it("removes only that record", async () => {
    load();
    expect(await remove(7)).toEqual({ success: true, error: null });
    expect(fakeApi.tables[table]).toEqual([other]);
    expect(revalidatePath).toHaveBeenCalled();
  });

  it("gives the API's reason when it refuses", async () => {
    load();
    fakeApi.refuseNext(409, "Still in use");
    expect(await remove(7)).toEqual({
      success: false,
      error: "Could not delete (409): Still in use",
    });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("says so when the API can't be reached", async () => {
    load();
    fakeApi.goOffline();
    expect(await remove(7)).toEqual({
      success: false,
      error: "Couldn't reach the server. Try again in a minute.",
    });
  });

  it("asks to sign in again when the session has ended", async () => {
    load();
    fakeApi.signedIn = false;
    expect(await remove(7)).toEqual({
      success: false,
      error: "Please sign in again.",
    });
    expect(fakeApi.tables[table]).toHaveLength(2);
  });
});
