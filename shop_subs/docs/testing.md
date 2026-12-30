# Tests

Run them with:

```
npm test
```

They also run on every pull request (`.github/workflows/tests.yml`).

## What they check

For every kind of record the app can save (customers, vehicles, estimates, parts and so on):

- adding, editing and deleting it works, and changes only that record
- the edit form sends the record's id and every field
- a failed save or delete says why, and the form keeps what was typed
- a backend that is down, or a session that has ended, gives a clear message
- every box in the edit form has a label connected to it
- a sign-in that runs out keeps what was typed and links to the sign-in page

For shop capacity: changing a day, a week or the normal hours touches only the days it should.

A link to a customer, vehicle or estimate that is gone gives its "not found" page, and an outage does not.

For the customer, vehicle and estimate searches: the search is kept in the page address, so Back works.

They never touch real data. A fake API in `tests/fake-api.ts` answers instead.

Not covered: signing in, managing users, page layouts, and whether the real backend works.

## When something changes

- **New kind of record:** add it to the list in `tests/records.tsx`. It then gets all the tests.
- **Backend change:** run `npm run test:update-api`. It reads the backend's rules from the `API_ADDRESS`
  in `.env.local` (rules only, no data) into `tests/api-contract.json`. Then run `npm test`.
