// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createUser, deleteUser, updateUser } from "@/actions/users";
import EmployeesTable from "@/app/(loggedin)/employees/employees-table";
import MarkupsTable from "@/app/(loggedin)/markups/markups-table";
import { NewUserForm } from "@/app/(loggedin)/ui/users-form";
import UsersTable from "@/app/(loggedin)/users/users-table";
import { fakeApi } from "./fake-api";

vi.mock("@/actions/users", () => ({
  createUser: vi.fn(),
  deleteUser: vi.fn(),
  updateUser: vi.fn(),
}));

beforeEach(() => {
  vi.resetAllMocks();
});
afterEach(cleanup);

const markups = [
  { id: 1, amount: 100, markup_factor: 1.5 },
  { id: 2, amount: 5, markup_factor: 2.5 },
];
const users = [
  { id: 1, username: "sam", is_admin: true, is_active: true },
  { id: 2, username: "alex", is_admin: false, is_active: false },
];

// Opens a row's menu and picks an item, then returns the dialog.
async function choose(row: string, item: string) {
  fireEvent.click(screen.getByRole("button", { name: `Actions for ${row}` }));
  fireEvent.click(await screen.findByRole("menuitem", { name: item }));
  return screen.findByRole("dialog");
}
const submit = (inside: HTMLElement) =>
  fireEvent.submit(inside.querySelector("form")!);
const closed = () =>
  waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

it("lists markup rules by cost, with the price each gives", () => {
  render(<MarkupsTable markups={markups} />);
  const rows = screen.getAllByRole("row").slice(1);
  expect(
    rows.map((row) =>
      within(row).getAllByRole("cell").slice(0, 3).map((c) => c.textContent),
    ),
  ).toEqual([
    ["$5.00", "× 2.5", "$12.50"],
    ["$100.00", "× 1.5", "$150.00"],
  ]);
  // Nothing can be changed from the list itself.
  expect(document.querySelector("input")).toBeNull();
});

it("edits the chosen rule in a dialog that closes once saved", async () => {
  fakeApi.tables.markups = markups.map((markup) => ({ ...markup }));
  render(<MarkupsTable markups={markups} />);
  const dialog = await choose("the $5.00 rule", "Edit");
  fireEvent.change(within(dialog).getByLabelText("Markup factor"), {
    target: { value: "3" },
  });
  fakeApi.refuseNext(409, "Locked");
  submit(dialog);
  expect((await screen.findByRole("alert")).textContent).toMatch(/Locked/);
  submit(dialog);
  await closed();
  expect(fakeApi.tables.markups).toEqual([
    markups[0],
    { id: 2, amount: 5, markup_factor: 3 },
  ]);
});

it("deletes only after confirming", async () => {
  fakeApi.tables.markups = markups.map((markup) => ({ ...markup }));
  render(<MarkupsTable markups={markups} />);
  const dialog = await choose("the $5.00 rule", "Delete");
  expect(fakeApi.writes).toEqual([]);
  fireEvent.click(within(dialog).getByRole("button", { name: "Delete" }));
  await closed();
  expect(fakeApi.tables.markups).toEqual([markups[0]]);
});

it("says a salary is hidden instead of showing $0", () => {
  const employee = {
    id: 1,
    customer_id: 3,
    first_name: "Sam",
    last_name: "Sample",
    title: "Tech",
  };
  render(
    <EmployeesTable
      employees={[
        { ...employee, salary: null },
        { ...employee, id: 2, salary: 52000 },
      ]}
    />,
  );
  expect(screen.getByText("Hidden")).not.toBeNull();
  expect(screen.getByText("$52,000.00")).not.toBeNull();
  expect(screen.queryByText("$0.00")).toBeNull();
});

it("edits a user, and keeps what was typed when it fails", async () => {
  vi.mocked(updateUser)
    .mockResolvedValueOnce({ success: false, error: "Name taken" })
    .mockResolvedValueOnce({ success: true, error: null });
  render(<UsersTable users={users} you='sam' />);
  const dialog = await choose("alex", "Edit");
  const name = within(dialog).getByLabelText<HTMLInputElement>("Username");
  fireEvent.change(name, { target: { value: "alexa" } });
  submit(dialog);
  expect((await screen.findByRole("alert")).textContent).toBe("Name taken");
  expect(name.value).toBe("alexa");
  submit(dialog);
  await closed();
  const sent = Object.fromEntries(vi.mocked(updateUser).mock.calls[1][1]);
  expect(sent).toMatchObject({
    id: "2",
    current_username: "alex",
    username: "alexa",
    password: "",
  });
  expect(sent.is_admin).toBeUndefined();
});

it("keeps your own admin access and account", async () => {
  vi.mocked(updateUser).mockResolvedValue({ success: true, error: null });
  render(<UsersTable users={users} you='sam' />);
  submit(await choose("sam", "Edit"));
  await closed();
  expect(vi.mocked(updateUser).mock.calls[0][1].getAll("is_admin")).toEqual([
    "on",
  ]);

  const dialog = await choose("sam", "Delete");
  expect(dialog.textContent).toMatch(/can't delete the account/);
  expect(within(dialog).queryByRole("button", { name: "Delete" })).toBeNull();
  expect(deleteUser).not.toHaveBeenCalled();
});

it("empties the add user form only once the user is added", async () => {
  vi.mocked(createUser)
    .mockResolvedValueOnce({ success: false, error: "Name taken" })
    .mockResolvedValueOnce({ success: true, error: null });
  const { container } = render(<NewUserForm />);
  const name = () => screen.getByLabelText<HTMLInputElement>("Username");
  fireEvent.change(name(), { target: { value: "jo" } });
  submit(container);
  await screen.findByRole("alert");
  expect(name().value).toBe("jo");
  submit(container);
  expect((await screen.findByRole("status")).textContent).toBe("User added.");
  await waitFor(() => expect(name().value).toBe(""));
});
