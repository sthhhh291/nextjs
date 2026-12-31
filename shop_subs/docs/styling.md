# Styling guide

## Stack

- Tailwind CSS v4: theme tokens live in `src/app/globals.css` (no tailwind.config).
- shadcn/ui components in `src/components/ui`. Use them before writing raw HTML controls.
- Icons: lucide-react only.

## Colors

- Use semantic tokens only: `bg-card`, `text-muted-foreground`, `border`, `bg-primary`, `text-destructive`.
- Never hard-code colors (`bg-gray-100`, `#fff`, `text-blue-600`). They break dark mode.
- To add a color, define a CSS variable in `:root` and `.dark` in globals.css, then map it in `@theme inline`.
- Hover backgrounds use `bg-hover` (a clear step from the page in both themes), not `bg-muted`/`bg-accent`.

## Layout

- Page container: `mx-auto max-w-7xl px-4 sm:px-6 lg:px-8`.
- Spacing scale: prefer `gap-*` over margins between siblings.

## Components

- Forms: use `Field`, `Label`, `Input`, `Select` from `@/components/ui`.
- Connect every label to its box: `htmlFor` and `id` both `` `${fieldId}-name` ``, with `fieldId` from `useId()`.
- Search pages keep the search in the address: `readSearch` in the page, `useSearchAddress` in the form.
- Every form shows its save error with `FormError` from `@/components/form-error` (it adds a sign-in link
  when the sign-in has run out), above the
  submit button. Dialog forms with uncontrolled fields use `keepTypedValues` and `useDialogError` from
  `@/lib/dialog-form`, so a failed save keeps what was typed.
- Repair order / estimate labels: `JobTypeBadge` from `@/components/job-type-badge`.
- Vehicle forms use `VinField` (`ui/vin-field.tsx`), which fills in the boxes named `year`, `make`,
  `car_model` and `engine` from the VIN. The lookup itself is `src/lib/vin.ts`.
- Pages that load data have a `loading.tsx` using `PageLoading`; parts of a page use `Suspense` with
  `LoadingLine`. Links that change what a page shows (day, month) use `LinkSpinner`.
- Buttons: `<Button>` with `variant` (default, ghost, outline, destructive). No custom button styles.
- Action buttons show text followed by a lucide icon with `data-icon='inline-end'`:
  Save → `Save`, Add/Create → `Plus`, Edit → `SquarePen`, Delete → `Trash2` (variant `destructive`),
  Print → `Printer`, View → `Eye`, Copy → `Copy`, Search → `Search`, Sign in/out → `LogIn`/`LogOut`,
  links in a list → `ChevronRight`.
- Form submit buttons use `SubmitButton` from `@/components/submit-button` (spinner while saving).
- The menu's links and groups are in `src/app/menu-groups.tsx`, shared by the side menu (tablets and
  computers) and the slide-out phone menu. The side menu takes page width, so prefer container queries
  (`@container`, `@2xl:`) over screen sizes for anything tight.
- The search box (Ctrl+K) is `src/app/quick-search.tsx`; what it finds is in `src/lib/quick-search.ts`.
- Nav links use `NavLink` from `@/components/nav-link`: it highlights the current page with `bg-primary`.
- Copy-to-clipboard uses `CopyButton` from `@/components/copy-button` (`iconOnly` inside inputs).
- A button that navigates renders a link: `<Button nativeButton={false} render={<Link href='…' />}>`.
  Never wrap a `<Button>` in a `<Link>`.
- Tables: `@/components/ui/table`.
- Boxes that open a customer, vehicle or estimate are in `ui/record-links.tsx`. Search pages show recently
  opened ones before a search (`ui/recently-opened.tsx`; the ids are in cookies, see `src/lib/recent.ts`).
- Lists of records show plain rows, each with a `RecordMenu` from `@/components/record-menu` (Edit opens
  the form in a dialog, Delete asks first). No open edit forms in a list.
- Merge classes with `cn()` from `@/lib/utils`.
