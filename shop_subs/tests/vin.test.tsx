// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import CarForm from "@/app/(loggedin)/ui/car-form";
import VehicleQuickAdd from "@/app/(loggedin)/ui/vehicle-quick-add";
import { decodeVin } from "@/lib/vin";
import { fakeApi } from "./fake-api";

const VIN = "1HGCM82633A004352";
const accord = {
  ModelYear: "2003",
  Make: "HONDA",
  Model: "Accord",
  DisplacementL: "2.998832712",
  EngineConfiguration: "V-Shaped",
  EngineCylinders: "6",
  FuelTypePrimary: "Gasoline",
  ErrorCode: "0",
};

const nhtsa = vi.fn<(url: string) => Promise<Response>>();
const answer = (car: object) =>
  nhtsa.mockImplementation(async () =>
    new Response(JSON.stringify({ Results: [car] })),
  );

beforeEach(() => {
  nhtsa.mockReset();
  answer(accord);
  vi.stubGlobal("fetch", (url: unknown, init?: RequestInit) =>
    String(url).startsWith("https://vpic.nhtsa.dot.gov/") ?
      nhtsa(String(url))
    : fakeApi.fetch(url, init),
  );
});
afterEach(cleanup);

describe("looking up a VIN", () => {
  it.each([
    [accord, ["2003", "Honda", "Accord", "3.0L V6"]],
    [
      { ModelYear: "2018", Make: "CHEVROLET", Model: "Silverado", Series: "1500", DisplacementL: "5.3", EngineCylinders: "8" },
      ["2018", "Chevrolet", "Silverado 1500", "5.3L 8 cyl"],
    ],
    [
      { ModelYear: "2017", Make: "FORD", Model: "F-350", Series: "Super Duty - Single Rear Wheel", DisplacementL: "6.7", EngineConfiguration: "V-Shaped", EngineCylinders: "8", FuelTypePrimary: "Diesel" },
      ["2017", "Ford", "F-350", "6.7L V8 Diesel"],
    ],
    [
      { ModelYear: "2019", Make: "TESLA", Model: "Model 3", FuelTypePrimary: "Electric" },
      ["2019", "Tesla", "Model 3", "Electric"],
    ],
    [
      { ModelYear: "2012", Make: "MERCEDES-BENZ", Model: "C-Class", DisplacementL: "1.8", EngineConfiguration: "In-Line", EngineCylinders: "4" },
      ["2012", "Mercedes-Benz", "C-Class", "1.8L I4"],
    ],
    [{ ModelYear: "2015", Make: "GMC", Model: "" }, ["2015", "GMC", "", ""]],
  ])("reads %o", async (car, expected) => {
    answer(car);
    const result = await decodeVin(VIN);
    expect(result.error === null && Object.values(result.details)).toEqual(expected);
  });

  it("ignores spaces, dashes and small letters", async () => {
    expect(await decodeVin(" 1hgcm826-33a 004352 ")).toMatchObject({ vin: VIN });
    expect(nhtsa.mock.calls[0][0]).toContain(`/${VIN}?`);
  });

  it.each(["", "1HGCM826", "1HGCM82633AOO4352", "1HGCM82633A00435/"])(
    "doesn't send %o",
    async (vin) => {
      expect((await decodeVin(vin)).error).toBeTruthy();
      expect(nhtsa).not.toHaveBeenCalled();
    },
  );

  it("explains when nothing is found or nobody answers", async () => {
    answer({ ErrorCode: "7", Make: "" });
    expect((await decodeVin(VIN)).error).toMatch(/no vehicle was found/i);
    nhtsa.mockImplementation(async () => new Response("", { status: 503 }));
    expect((await decodeVin(VIN)).error).toMatch(/isn't answering/i);
    nhtsa.mockRejectedValue(new TypeError("fetch failed"));
    expect((await decodeVin(VIN)).error).toMatch(/isn't answering/i);
  });
});

describe("filling in the vehicle form", () => {
  const box = (name: RegExp) => screen.getByLabelText<HTMLInputElement>(name);

  async function openNew() {
    render(<CarForm car={null} customer_id={3} />);
    fireEvent.click(screen.getByRole("button", { name: /add vehicle/i }));
    fireEvent.change(await screen.findByLabelText("VIN"), {
      target: { value: VIN.toLowerCase() },
    });
  }
  const fill = () =>
    fireEvent.click(screen.getByRole("button", { name: /fill in from vin/i }));

  it("fills in the boxes and saves them", async () => {
    await openNew();
    fireEvent.change(box(/color/i), { target: { value: "Red" } });
    fill();
    expect((await screen.findByRole("status")).textContent).toBe(
      "Filled in 2003 Honda Accord 3.0L V6.",
    );
    expect(fakeApi.writes).toEqual([]);

    fireEvent.submit(document.querySelector("form")!);
    await waitFor(() => expect(fakeApi.writes).toHaveLength(1));
    expect(fakeApi.writes[0].body).toMatchObject({
      year: 2003,
      make: "Honda",
      car_model: "Accord",
      engine: "3.0L V6",
      vin: VIN,
      color: "Red",
    });
  });

  it("looks up on Enter instead of saving", async () => {
    await openNew();
    const notPrevented = fireEvent.keyDown(box(/^vin$/i), { key: "Enter" });
    expect(notPrevented).toBe(false);
    await screen.findByRole("status");
    expect(box(/^make$/i).value).toBe("Honda");
  });

  it("keeps what the VIN doesn't say, and warns about a likely typo", async () => {
    answer({ ...accord, Model: "", ErrorCode: "1,14" });
    await openNew();
    fireEvent.change(box(/^model$/i), { target: { value: "Accord EX" } });
    fill();
    const { textContent } = await screen.findByRole("status");
    expect(textContent).toMatch(/doesn't give the model, so check/);
    expect(textContent).toMatch(/may have a typo/);
    expect(box(/^model$/i).value).toBe("Accord EX");
  });

  it("changes nothing when the lookup fails", async () => {
    nhtsa.mockRejectedValue(new TypeError("fetch failed"));
    await openNew();
    const year = box(/^year$/i).value;
    fill();
    await screen.findByRole("alert");
    expect(box(/^year$/i).value).toBe(year);
    expect(box(/^make$/i).value).toBe("");
  });

  it("works when adding a vehicle to an estimate", async () => {
    render(<VehicleQuickAdd mode='customer' onCreated={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: /new customer/i }));
    fireEvent.change(await screen.findByLabelText("VIN"), { target: { value: VIN } });
    fill();
    await screen.findByRole("status");
    expect(box(/^make$/i).value).toBe("Honda");
    expect(box(/^engine$/i).value).toBe("3.0L V6");
  });
});
