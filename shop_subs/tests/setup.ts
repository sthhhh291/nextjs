import { afterEach, beforeEach, vi } from "vitest";
import { fakeApi } from "./fake-api";

// Stand-ins for the parts of Next.js that only work inside a real request.
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      name === "access_token" && fakeApi.signedIn ?
        { name, value: "test-token" }
      : undefined,
  }),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
export const router = { push: vi.fn(), refresh: vi.fn() };
vi.mock("next/navigation", () => ({
  useRouter: () => router,
  notFound: () => {
    throw new Error("NOT FOUND");
  },
  redirect: (path: string) => {
    throw new Error(`REDIRECT ${path}`);
  },
}));

beforeEach(() => {
  fakeApi.reset();
  vi.stubGlobal("fetch", fakeApi.fetch);
  // Failed saves log their status on purpose; keep the test output readable.
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.clearAllMocks();
});
