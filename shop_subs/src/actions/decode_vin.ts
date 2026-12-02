"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";

const baseUrl =
  "https://ms.myplace4parts.com/vehicle/1.2/vehicle/decode?catalogId=111&covListId=23702&countryId=US&mclOrgId=23702";
// IL:2061033b     "https://ms.myplace4parts.com/vehicle/1.2/vehicle/decode?catalogId=111&covListId=23702&countryId=US&mclOrgId=23702"

export const getCarInfo = async (license: string) => {
  //   const cookieStore = await cookies();
  //   const accessToken = cookieStore.get("access_token")?.value;
  const res = await fetch(`${baseUrl}`, {
    method: "POST",
    headers: {
      Authorization: process.env.MYPLACE4PARTS_TOKEN ?? "",
    },
  });
  if (!res.ok) {
    console.error("Failed to fetch customer phones:", res.statusText);
    throw new Error("Failed to fetch customer phones");
  }
  const data = await res.json();
  console.log("vin result", data);
  return data;
};

