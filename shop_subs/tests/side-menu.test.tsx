// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import SideMenu from "@/app/side-menu";
import { parseSideMenu } from "@/lib/side-menu";

vi.mock("next/navigation", () => ({ usePathname: () => "/cars/12" }));

beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({
    matches: true,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  document.cookie = "side_menu=; max-age=0; path=/";
});

const links = () => screen.getAllByRole("link").map((link) => link.textContent);

it("shows money and shop setup only to admins", () => {
  render(<SideMenu isAdmin={false} initialState='auto' />);
  expect(links()).toEqual([
    "Schedule",
    "Customers",
    "Cars",
    "Estimates",
    "Parts orders",
  ]);
  cleanup();
  render(<SideMenu isAdmin initialState='auto' />);
  expect(links()).toContain("Shop settings");
  expect(links()).toHaveLength(11);
});

it("marks the section a page belongs to", () => {
  render(<SideMenu isAdmin initialState='auto' />);
  expect(screen.getByRole("link", { current: "page" }).textContent).toBe("Cars");
});

it("collapses, keeps the links' names, and remembers it", () => {
  render(<SideMenu isAdmin initialState='auto' />);
  fireEvent.click(screen.getByRole("button", { name: "Collapse menu" }));
  expect(screen.getByRole("link", { name: "Customers" }).title).toBe("Customers");
  expect(document.cookie).toContain("side_menu=closed");
  fireEvent.click(screen.getByRole("button", { name: "Expand menu" }));
  expect(document.cookie).toContain("side_menu=open");
});

it("ignores a saved value it doesn't know", () => {
  expect(parseSideMenu("closed")).toBe("closed");
  expect(parseSideMenu("sideways")).toBe("auto");
  expect(parseSideMenu(undefined)).toBe("auto");
});
