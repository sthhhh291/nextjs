// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ConfirmDeleteButton } from "@/components/confirm-delete-button";
import MarkupForm from "@/app/(loggedin)/ui/markup-form";
import { contract, fakeApi } from "./fake-api";
import { records } from "./records";

afterEach(cleanup);

// Everything a form would send, apart from React's own hidden fields.
const filledIn = (form: HTMLFormElement) =>
  [...new FormData(form)].filter(([name]) => !name.startsWith("$"));

// Types something new in every plain box: 5 becomes 6, and "Ford" "Fordx".
function typeInEveryBox(form: HTMLFormElement) {
  const boxes = form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
    "textarea[name], input[name]:not([type=hidden], [type=date], [role=combobox], [aria-hidden=true])",
  );
  expect(boxes.length).toBeGreaterThan(0);
  for (const box of boxes) {
    const { value } = box;
    const isNumber = value !== "" && Number.isFinite(Number(value));
    fireEvent.change(box, {
      target: { value: isNumber ? String(Number(value) + 1) : `${value}x` },
    });
  }
}

describe.each(records)("the edit form for a $name", (record) => {
  const { table, saved } = record;

  async function openForm() {
    fakeApi.tables[table] = [{ ...saved }];
    render(record.form(saved as never));
    if (!document.querySelector("form")) {
      fireEvent.click(screen.getByRole("button", { name: /^edit/i }));
    }
    return waitFor(() => {
      const form = document.querySelector("form");
      if (!form) throw new Error("The form didn't open");
      return form;
    });
  }

  it("keeps what was typed when the sign-in has run out", async () => {
    const form = await openForm();
    typeInEveryBox(form);
    const typed = filledIn(form);
    fakeApi.signedIn = false;
    fireEvent.submit(form);

    const link = await screen.findByRole("link", { name: /sign-in page/i });
    expect(link.closest("[role=alert]")?.textContent).toBe(
      "You've been signed out. Open the sign-in page (new tab), then come back here and try again.",
    );
    expect(link.getAttribute("target")).toBe("_blank");
    expect(filledIn(form)).toEqual(typed);
    expect(fakeApi.writes).toEqual([]);

    // Signed in again in the other tab: the same form now saves.
    fakeApi.signedIn = true;
    fireEvent.submit(form);
    await waitFor(() => expect(fakeApi.writes).toHaveLength(1));
  });

  it("sends the whole record to the right place", async () => {
    const form = await openForm();
    fireEvent.submit(form);
    await waitFor(() => expect(fakeApi.writes).toHaveLength(1));

    const path = table === "admin" ? "/admin" : `/${table}/7`;
    const [write] = fakeApi.writes;
    expect(write.method).toBe("PUT");
    expect(write.path.replace(/\/$/, "")).toBe(path);
    // Saving without changes must leave the record as it was...
    expect(fakeApi.tables[table]).toEqual([saved]);
    // ...because every field was sent, not because one was left out.
    const rules = contract[`PUT ${path.replace("7", "{id}")}`];
    expect(Object.keys(write.body ?? {})).toEqual(
      expect.arrayContaining(Object.keys(rules)),
    );
  });

  it("shows why a save failed and keeps what was typed", async () => {
    const form = await openForm();
    const original = filledIn(form);
    typeInEveryBox(form);
    const typed = filledIn(form);
    expect(typed).not.toEqual(original);
    fakeApi.refuseNext(409, "Already exists");
    fireEvent.submit(form);
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toBe("Could not save (409): Already exists");
    expect(filledIn(document.querySelector("form")!)).toEqual(typed);
  });
});

describe.each(records)("the labels in the $name form", ({ form, saved }) => {
  it("each belong to a box, and every box has one", async () => {
    render(form(saved as never));
    if (!document.querySelector("form")) {
      fireEvent.click(screen.getByRole("button", { name: /^edit/i }));
    }
    const element = await waitFor(() => {
      const found = document.querySelector("form");
      if (!found) throw new Error("The form didn't open");
      return found;
    });
    for (const label of element.querySelectorAll<HTMLLabelElement>("label[for]")) {
      expect(element.querySelector(`[id="${label.htmlFor}"]`), label.textContent!)
        .not.toBeNull();
    }
    for (const box of element.querySelectorAll<HTMLInputElement>(
      "textarea, input:not([type=hidden], [aria-hidden=true])",
    )) {
      expect(box.labels?.length, box.name).toBeGreaterThan(0);
    }
  });
});

describe("saving without a dialog", () => {
  it.each(["markup", "shop settings", "employee"])("says a %s was saved", async (name) => {
    const record = records.find((r) => r.name === name)!;
    fakeApi.tables[record.table] = [{ ...record.saved }];
    render(record.form(record.saved as never));
    fireEvent.submit(document.querySelector("form")!);
    expect((await screen.findByRole("status")).textContent).toBe("Saved.");
  });

  it("empties the add markup form, so it can't be added twice", async () => {
    render(<MarkupForm markup={null} />);
    const amount = screen.getByLabelText<HTMLInputElement>("Amount");
    const factor = screen.getByLabelText<HTMLInputElement>("Markup Factor");
    fireEvent.change(amount, { target: { value: "100" } });
    fireEvent.change(factor, { target: { value: "1.6" } });
    fireEvent.submit(document.querySelector("form")!);
    expect((await screen.findByRole("status")).textContent).toBe("Markup added.");
    await waitFor(() => expect([amount.value, factor.value]).toEqual(["", ""]));
    expect(fakeApi.tables.markups).toHaveLength(1);
  });
});

describe("the delete button", () => {
  // Waits for the button: it reads "Deleting..." while a delete is running.
  const press = async (name: string) =>
    fireEvent.click((await screen.findAllByRole("button", { name })).at(-1)!);

  it("stays open with the reason, then closes once it works", async () => {
    const onConfirm = vi
      .fn()
      .mockResolvedValueOnce({ success: false, error: "Still in use" })
      .mockResolvedValueOnce({ success: true, error: null });
    render(<ConfirmDeleteButton title='Delete this phone?' onConfirm={onConfirm} />);
    await press("Delete");
    await screen.findByText("Delete this phone?");
    expect(onConfirm).not.toHaveBeenCalled();

    await press("Delete");
    expect((await screen.findByRole("alert")).textContent).toBe("Still in use");
    await press("Delete");
    await waitFor(() => expect(screen.queryByText("Delete this phone?")).toBeNull());
    expect(onConfirm).toHaveBeenCalledTimes(2);
  });
});
