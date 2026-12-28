// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import CarsPage from "@/app/(loggedin)/cars/(search)/page";
import CustomersPage from "@/app/(loggedin)/customers/(search)/page";
import EstimatesPage from "@/app/(loggedin)/estimates/(search)/page";
import { fakeApi } from "./fake-api";
import { records } from "./records";
import { router } from "./setup";

afterEach(cleanup);

const row = (name: string) => ({ ...records.find((r) => r.name === name)!.saved });

const searches = [
  {
    path: "/customers",
    Page: CustomersPage,
    record: row("customer"),
    box: "Search customers",
    param: "name",
    apiParam: "searchTerm",
    result: /Sam Sample/,
  },
  {
    path: "/cars",
    Page: CarsPage,
    record: { ...row("vehicle"), car: "2018 Ford Escape", customer: "Sam Sample" },
    box: "Search vehicles",
    param: "vehicle",
    apiParam: "carTerm",
    result: /Ford Escape/,
  },
  {
    path: "/estimates",
    Page: EstimatesPage,
    record: { ...row("estimate"), car: "2018 Ford Escape", customer: "Sam Sample" },
    box: "Search by job description",
    param: "job",
    apiParam: "subEstimateTerm",
    result: /Ford Escape/,
  },
];

describe.each(searches)("searching $path", (search) => {
  const { path, Page, record, box, param, apiParam, result } = search;
  const open = async (params: Record<string, string>) => {
    fakeApi.tables[path.slice(1)] = [record];
    const page = await Page({ searchParams: Promise.resolve(params) });
    return render(page);
  };
  // The estimates page also loads employees, for its "New estimate" form.
  const reads = () => fakeApi.reads.filter((url) => url.pathname.startsWith(path));
  const boxValue = () => screen.getByLabelText<HTMLInputElement>(box).value;
  const submit = () => fireEvent.submit(document.querySelector("form")!);

  it("waits for a search before asking the API", async () => {
    await open({});
    expect(reads()).toEqual([]);
    expect(screen.queryByText(result)).toBeNull();
  });

  it("shows the search in the address, as after pressing Back", async () => {
    await open({ [param]: "smith & co", page: "2" });
    expect(boxValue()).toBe("smith & co");
    expect(screen.getByText(result)).toBeTruthy();
    expect(screen.getByText(/^Page 2 of 3/)).toBeTruthy();
    expect(reads()[0].searchParams.get(apiParam)).toBe("smith & co");
    expect(reads()[0].searchParams.get("page")).toBe("2");
  });

  it("puts a new search in the address", async () => {
    await open({});
    fireEvent.change(screen.getByLabelText(box), { target: { value: " a&b " } });
    submit();
    expect(router.push).toHaveBeenCalledWith(`${path}?${param}=a%26b`);
  });

  it("lists everything for a blank search", async () => {
    await open({});
    submit();
    expect(router.push).toHaveBeenCalledWith(`${path}?page=1`);
    cleanup();
    await open({ page: "1" });
    expect(screen.getByText(result)).toBeTruthy();
  });

  it("changes pages within the search shown, not what is being typed", async () => {
    await open({ [param]: "ford" });
    fireEvent.change(screen.getByLabelText(box), { target: { value: "honda" } });
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(router.push).toHaveBeenCalledWith(`${path}?${param}=ford&page=2`);
  });

  it("refills the box when Back changes the search", async () => {
    const view = await open({ [param]: "honda" });
    view.rerender(await Page({ searchParams: Promise.resolve({ [param]: "ford" }) }));
    expect(boxValue()).toBe("ford");
  });

  it("keeps the search and says so when it fails", async () => {
    fakeApi.readsFail = true;
    await open({ [param]: "ford" });
    expect(screen.getByRole("alert").textContent).toMatch(/^Couldn't search/);
    expect(boxValue()).toBe("ford");
  });

  it("ignores a page number that makes no sense", async () => {
    await open({ [param]: "ford", page: "-3" });
    expect(reads()[0].searchParams.get("page")).toBe("1");
  });
});
