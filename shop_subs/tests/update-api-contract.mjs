// Refreshes api-contract.json, the rules the fake API follows, from the
// backend's own description of itself. Only reads /openapi.json, never data.
// Run it after changing the backend: npm run test:update-api
import { writeFileSync } from "node:fs";

const res = await fetch(new URL("/openapi.json", process.env.API_ADDRESS));
if (!res.ok) throw new Error(`Couldn't read the API's rules (${res.status})`);
const api = await res.json();

const contract = {};
for (const [path, methods] of Object.entries(api.paths)) {
  if (path.startsWith("/auth")) continue; // sign-in and users aren't tested
  for (const method of ["post", "put", "delete"]) {
    if (!methods[method]) continue;
    const ref =
      methods[method].requestBody?.content?.["application/json"]?.schema?.$ref;
    const schema = ref && api.components.schemas[ref.split("/").pop()];
    const fields = {};
    for (const [name, field] of Object.entries(schema?.properties ?? {})) {
      const types = (field.anyOf ?? [field]).map((option) => option.type);
      fields[name] = {
        type: types.find((type) => type !== "null"),
        ...(types.includes("null") && { nullable: true }),
        ...(schema.required?.includes(name) && { required: true }),
      };
    }
    const place = path.replace(/\/$/, "").replace(/\{[^}]+\}/g, "{id}");
    contract[`${method.toUpperCase()} ${place}`] = fields;
  }
}

writeFileSync(
  new URL("./api-contract.json", import.meta.url),
  `${JSON.stringify(contract, null, 2)}\n`,
);
console.log(`Saved the rules for ${Object.keys(contract).length} requests.`);
