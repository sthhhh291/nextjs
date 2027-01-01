import contractJson from "./api-contract.json";

// A copy of the backend that lives in memory. It follows the real API's rules
// for saving and deleting (api-contract.json, taken from its /openapi.json):
// which paths exist, which fields are required and what type each one is.
// Fields the API doesn't know are ignored, as they are there.

type Rule = { type: string; nullable?: boolean; required?: boolean };
export type Row = Record<string, unknown>;

export const contract: Record<string, Record<string, Rule>> = contractJson;

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status });

// Reads a value the way the API does: "12" is accepted as a number, but "" and
// "abc" are not. Returns undefined when the value isn't allowed.
function readValue(value: unknown, rule: Rule) {
  if (value === null) return rule.nullable ? null : undefined;
  if (rule.type === "string" || rule.type === "boolean") {
    return typeof value === rule.type ? value : undefined;
  }
  if (typeof value === "boolean" || value === "") return undefined;
  const number = Number(value);
  if (!Number.isFinite(number)) return undefined;
  if (rule.type === "integer" && !Number.isInteger(number)) return undefined;
  return number;
}

function daysBetween(range: URLSearchParams) {
  const start = range.get("start_date")!;
  const end = range.get("end_date") ?? start;
  const days: string[] = [];
  for (let day = new Date(start); ; day.setUTCDate(day.getUTCDate() + 1)) {
    const text = day.toISOString().slice(0, 10);
    if (text > end) return days;
    days.push(text);
  }
}

class FakeApi {
  tables: Record<string, Row[]> = {};
  /** Every save and delete received, in order. */
  writes: { method: string; path: string; body: Row | null }[] = [];
  /** The address of every request for data, in order. */
  reads: URL[] = [];
  /** Requests for data get no answer. */
  readsFail = false;
  /** Whether the browser has a session cookie. */
  signedIn = true;
  private nextFailure: "offline" | { status: number; detail: string } | null =
    null;
  private nextId = 100;

  reset() {
    this.tables = {};
    this.writes = [];
    this.reads = [];
    this.readsFail = false;
    this.signedIn = true;
    this.nextFailure = null;
    this.nextId = 100;
  }

  /** The next save or delete is refused with this reason. */
  refuseNext(status: number, detail: string) {
    this.nextFailure = { status, detail };
  }

  /** The next save or delete gets no answer. */
  goOffline() {
    this.nextFailure = "offline";
  }

  fetch = async (input: unknown, init: RequestInit = {}): Promise<Response> => {
    const url = new URL(String(input));
    if (url.origin !== process.env.API_ADDRESS) {
      throw new Error(`Tests may only call the fake API, not ${url.origin}`);
    }
    const method = init.method ?? "GET";
    const [table, id, part] = url.pathname.split("/").filter(Boolean);
    const rows = (this.tables[table] ??= []);

    if (new Headers(init.headers).get("Authorization") !== "Bearer test-token") {
      return json(401, { detail: "Not authenticated" });
    }
    if (method === "GET") {
      if (table === "admin") return json(200, rows[0]);
      this.reads.push(url);
      if (this.readsFail) throw new TypeError("fetch failed");
      if (table === "capacity") return this.readCapacity(url, id);
      // A list that belongs to a record, such as "customers/3/phones".
      if (part && this.tables[`${table}/${id}/${part}`]) {
        return json(200, this.tables[`${table}/${id}/${part}`]);
      }
      if (id) {
        const row = rows.find((r) => String(r.id) === id);
        return row ? json(200, row) : json(404, { detail: "Not found" });
      }
      if (["customers", "cars", "estimates"].includes(table)) {
        const page = Number(url.searchParams.get("page") ?? 1);
        return json(200, { items: rows, page, pages: 3, total: 55 });
      }
      return json(200, rows);
    }

    const body = init.body ? JSON.parse(String(init.body)) : null;
    this.writes.push({ method, path: url.pathname, body });
    const failure = this.nextFailure;
    this.nextFailure = null;
    if (failure === "offline") throw new TypeError("fetch failed");
    if (failure) return json(failure.status, { detail: failure.detail });

    const place = table === "capacity" ? `/${id}` : id ? "/{id}" : "";
    const rules = contract[`${method} /${table}${place}`];
    if (!rules) return json(405, { detail: "Method Not Allowed" });

    const values: Row = {};
    const problems: { loc: string[]; msg: string }[] = [];
    for (const [name, rule] of Object.entries(rules)) {
      if (!(name in (body ?? {}))) {
        if (rule.required) {
          problems.push({ loc: ["body", name], msg: "Field required" });
        }
        continue;
      }
      values[name] = readValue(body[name], rule);
      if (values[name] === undefined) {
        problems.push({
          loc: ["body", name],
          msg: `Input should be a valid ${rule.type}`,
        });
      }
    }
    if (problems.length) return json(422, { detail: problems });

    if (table === "capacity") return this.writeCapacity(method, url, id, values);
    if (method === "POST") {
      const row = { id: this.nextId++, ...values };
      rows.push(row);
      return json(200, row);
    }
    // Shop settings are a single record, saved without an id.
    const row = table === "admin" ? rows[0] : rows.find((r) => String(r.id) === id);
    if (!row) return json(404, { detail: "Not found" });
    if (method === "DELETE") {
      rows.splice(rows.indexOf(row), 1);
      return new Response(null, { status: 204 });
    }
    return json(200, Object.assign(row, values));
  };

  // Capacity is one row per day with its own hours, plus one with a null date
  // that holds the normal hours.
  private readCapacity(url: URL, id?: string) {
    const rows = this.tables.capacity;
    const normal = rows.find((r) => r.date === null)?.hours ?? null;
    if (id === "default") {
      return normal === null ?
          json(404, { detail: "Default capacity is not set" })
        : json(200, { hours: normal });
    }
    return json(
      200,
      daysBetween(url.searchParams).map((date) => {
        const own = rows.find((r) => r.date === date);
        return {
          date,
          hours: own?.hours ?? normal,
          is_default: !own,
          note: own?.note ?? null,
        };
      }),
    );
  }

  private writeCapacity(method: string, url: URL, id: string, values: Row) {
    const dates: (string | null)[] =
      id === "default" ? [null]
      : method === "DELETE" ? daysBetween(url.searchParams)
      : daysBetween(new URLSearchParams(values as Record<string, string>));
    const kept = this.tables.capacity.filter(
      (r) => !dates.includes(r.date as string | null),
    );
    const { hours, note = null } = values;
    this.tables.capacity =
      method === "DELETE" ? kept : (
        [...kept, ...dates.map((date) => ({ date, hours, note }))]
      );
    return json(200, {});
  }
}

export const fakeApi = new FakeApi();
