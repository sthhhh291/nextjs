// Looks up a VIN with the free decoder of the US road safety agency (NHTSA).
// The browser asks it directly; no key is needed and only the VIN is sent.
// https://vpic.nhtsa.dot.gov/api/

/** Named like the vehicle form's boxes. Empty when the VIN doesn't say. */
export type VinDetails = {
  year: string;
  make: string;
  car_model: string;
  engine: string;
};

export type VinResult =
  | { error: string }
  | {
      error: null;
      vin: string;
      details: VinDetails;
      /** The VIN's built-in check failed: probably a typing mistake. */
      suspect: boolean;
    };

type Decoded = Record<string, string | null | undefined>;

export const cleanVin = (vin: string) =>
  vin.replace(/[\s-]+/g, "").toUpperCase();

// "MERCEDES-BENZ" becomes "Mercedes-Benz"; BMW and GMC stay as they are.
function makeName(make: string) {
  if (/^(BMW|GMC)$/.test(make)) return make;
  return make
    .toLowerCase()
    .replace(/(^|[\s-])[a-z]/g, (start) => start.toUpperCase());
}

// "Silverado" with series "1500" becomes "Silverado 1500". Other kinds of
// series are internal codes or repeat the model.
function modelName({ Model, Series }: Decoded) {
  if (!Model) return "";
  return Series && /^\d{4}$/.test(Series) ? `${Model} ${Series}` : Model;
}

// Such as "3.7L V6", "2.5L 4 cyl", "6.7L V8 Diesel" or "Electric".
function engineName(car: Decoded) {
  const liters = Number(car.DisplacementL);
  const cylinders = car.EngineCylinders;
  const layout =
    car.EngineConfiguration === "V-Shaped" ? "V"
    : car.EngineConfiguration === "In-Line" ? "I"
    : null;
  const fuel = car.FuelTypePrimary;
  return [
    liters > 0 && `${liters.toFixed(1)}L`,
    cylinders && (layout ? `${layout}${cylinders}` : `${cylinders} cyl`),
    (fuel === "Diesel" || fuel === "Electric") && fuel,
  ]
    .filter(Boolean)
    .join(" ");
}

export async function decodeVin(typed: string): Promise<VinResult> {
  const vin = cleanVin(typed);
  if (!vin) return { error: "Enter the VIN first." };
  if (vin.length !== 17) {
    return {
      error: `A VIN has 17 characters; this one has ${vin.length}. Vehicles from before 1981 can't be looked up.`,
    };
  }
  if (!/^[A-HJ-NPR-Z0-9]+$/.test(vin)) {
    return {
      error:
        "A VIN has only letters and numbers, and never I, O or Q. Check for a 1 or 0.",
    };
  }

  let car: Decoded | undefined;
  try {
    const res = await fetch(
      `https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVinValues/${vin}?format=json`,
      { signal: AbortSignal.timeout(15_000) },
    );
    if (!res.ok) throw new Error(`VIN lookup failed (${res.status})`);
    car = (await res.json()).Results?.[0];
  } catch (error) {
    console.error("Failed to decode VIN:", error);
    return {
      error:
        "The VIN lookup isn't answering. Try again, or fill in the details yourself.",
    };
  }

  if (!car?.Make) {
    return { error: "No vehicle was found for this VIN. Check it for typos." };
  }
  return {
    error: null,
    vin,
    details: {
      year: car.ModelYear ?? "",
      make: makeName(car.Make),
      car_model: modelName(car),
      engine: engineName(car),
    },
    // Code 1 is a wrong check digit. Several codes come as "1,14".
    suspect: (car.ErrorCode ?? "").split(",").includes("1"),
  };
}
