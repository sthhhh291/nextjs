// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/search/route";
import { QuickSearchProvider } from "@/app/quick-search";
import SearchButton from "@/app/search-button";
import { SIGN_IN_AGAIN } from "@/lib/sign-in";
import { fakeApi } from "./fake-api";
import { records } from "./records";
import { router } from "./setup";

const row = (name: string) => ({ ...records.find((r) => r.name === name)!.saved });
const ask = (term: string) =>
  GET(new Request(`http://shop.test/api/search?${new URLSearchParams({ term })}`));
const groups = async (term: string) =>
  ((await (await ask(term)).json()).groups as { name: string }[]).map(
    ({ name }) => name,
  );

const customer = {
  ...row("customer"),
  id: 7,
  first_name: "Sam",
  last_name: "Sample",
};

beforeEach(() => {
  fakeApi.tables = {
    customers: [customer],
    cars: [
      { ...row("vehicle"), id: 3, customer_id: 7, car: "2018 Ford Escape", customer: "Sam Sample" },
    ],
    estimates: [{ ...row("estimate"), id: 4321, car_id: 3 }],
    phones: [{ id: 1, customer_id: 7, number: "(618) 555-0123", type: "home" }],
  };
});

describe("what it finds", () => {
  it("finds an estimate by its number, with or without #", async () => {
    for (const term of ["4321", "#4321"]) {
      const { groups } = await (await ask(term)).json();
      expect(groups[0].name).toBe("Estimates");
      expect(groups[0].items[0].href).toBe("/estimates/4321");
    }
    expect(await groups("4322")).not.toContain("Estimates");
  });

  it("finds a phone number however it's typed", async () => {
    for (const term of ["555-0123", "618.555.0123", "+1 618 555 0123", "0123"]) {
      const { groups } = await (await ask(term)).json();
      const found = groups.find((g: { name: string }) => g.name === "Phone numbers");
      expect(found.items).toEqual([
        { href: "/customers/7", title: "Sam Sample", detail: "(618) 555-0123" },
      ]);
    }
    expect(await groups("555-9999")).not.toContain("Phone numbers");
  });

  it("puts the unit asked for first, and says which plate matched", async () => {
    const car = (id: number, fleet_number: string, license: string) => ({
      ...row("vehicle"),
      id,
      customer_id: 7,
      fleet_number,
      license,
      vin: "",
      car: "2018 Ford Escape",
      customer: "Sam Sample",
    });
    fakeApi.tables.cars = [car(1, "136", "XY36Z"), car(2, "36", "")];
    for (const term of ["36", "#36", "unit 36"]) {
      const { groups } = await (await ask(term)).json();
      const found = groups.find((g: { name: string }) => g.name === "Vehicles");
      expect(found.items[0].title).toBe("Unit 36 · 2018 Ford Escape");
      expect(found.items[1].detail).toBe("Sam Sample · Plate XY36Z");
    }
  });

  it("only reads the phone list for something like a phone number", async () => {
    await ask("sample");
    expect(fakeApi.reads.map((url) => url.pathname)).not.toContain("/phones/");
  });

  it("says when it can't search, or the sign-in ran out", async () => {
    fakeApi.readsFail = true;
    expect((await ask("sample")).status).toBe(502);
    fakeApi.signedIn = false;
    const res = await ask("sample");
    expect(res.status).toBe(401);
    expect((await res.json()).error).toBe(SIGN_IN_AGAIN);
  });
});

describe("the search box", () => {
  const answer = vi.fn();
  const items = [
    { href: "/customers/7", title: "Sam Sample", detail: "" },
    { href: "/customers/8", title: "Sue Sample", detail: "" },
  ];
  const reply = (list: typeof items) =>
    Response.json({ groups: [{ name: "Customers", items: list, more: false }] });

  beforeEach(() => {
    answer.mockImplementation(async () => reply(items));
    vi.stubGlobal("fetch", answer);
    render(
      <QuickSearchProvider>
        <SearchButton />
      </QuickSearchProvider>,
    );
  });
  afterEach(cleanup);

  const type = async (value: string) => {
    const box = await screen.findByRole("combobox");
    fireEvent.change(box, { target: { value } });
    return box;
  };

  it("opens with Ctrl+K and goes to the match picked with the keyboard", async () => {
    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    const box = await type("sample");
    await screen.findByText("Sue Sample");
    fireEvent.keyDown(box, { key: "ArrowDown" });
    fireEvent.keyDown(box, { key: "Enter" });
    expect(router.push).toHaveBeenCalledWith("/customers/8");
  });

  it("goes straight to a single match when Enter comes first", async () => {
    answer.mockImplementation(async () => reply(items.slice(0, 1)));
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    fireEvent.keyDown(await type("sam"), { key: "Enter" });
    await vi.waitFor(() =>
      expect(router.push).toHaveBeenCalledWith("/customers/7"),
    );
  });

  it("lets the person pick when Enter comes first and several match", async () => {
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    fireEvent.keyDown(await type("sample"), { key: "Enter" });
    await screen.findByText("Sue Sample");
    expect(router.push).not.toHaveBeenCalled();
  });

  it("shows why a search failed", async () => {
    answer.mockRejectedValue(new TypeError("fetch failed"));
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    await type("sample");
    expect((await screen.findByRole("alert")).textContent).toMatch(/Couldn't search/);
  });
});
