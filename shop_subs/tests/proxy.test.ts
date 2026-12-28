import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { proxy } from "@/proxy";

const visit = (
  path: string,
  { method = "GET", headers = {} }: { method?: string; headers?: HeadersInit } = {},
) =>
  proxy(new NextRequest(`http://shop.test${path}`, { method, headers })).headers.get(
    "location",
  );
const save = { method: "POST", headers: { "next-action": "abc" } };

describe("without a sign-in", () => {
  it("sends pages to the sign-in page, and back afterwards", () => {
    expect(visit("/cars?customer=sam")).toBe(
      "http://shop.test/login?from=%2Fcars%3Fcustomer%3Dsam",
    );
    expect(visit("/admin")).toBe("http://shop.test/login?from=%2Fadmin");
  });

  it("lets a save through, so the form can say why it was refused", () => {
    expect(visit("/cars/1", save)).toBeNull();
    expect(visit("/admin", save)).toBeNull();
  });

  it("doesn't let a page through for looking a bit like a save", () => {
    expect(visit("/cars/1", { headers: save.headers })).toMatch(/login/);
    expect(visit("/cars/1", { method: "POST" })).toMatch(/login/);
  });
});

it("still keeps admin pages and saves from other users", () => {
  const headers = { cookie: "access_token=token" };
  expect(visit("/admin", { headers })).toBe("http://shop.test/schedule");
  expect(
    visit("/admin", { method: "POST", headers: { ...headers, "next-action": "abc" } }),
  ).toBe("http://shop.test/schedule");
});
