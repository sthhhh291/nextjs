import { cache } from "react";
import { cookies } from "next/headers";
import { getadmin } from "@/actions/admin";
import {
  CAPACITY_COOKIE,
  parseDayCapacities,
  type CapacitySettings,
} from "@/lib/capacity";

// Read once per page, though the week and the day both need it. The schedule
// still works without the shop settings, just with no capacity to compare to.
export const getCapacitySettings = cache(
  async (): Promise<CapacitySettings> => {
    const admin = await getadmin().catch(() => null);
    const shared = admin?.daily_capacity_hours;
    return {
      default: shared === null || shared === undefined ? null : Number(shared),
      days: parseDayCapacities((await cookies()).get(CAPACITY_COOKIE)?.value),
    };
  },
);
