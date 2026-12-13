---
AI_CONTEXT: true
LAST_UPDATED: 2026-11-15
TECH_STACK: Bun 1.4.0, React 19, Hono, PostgreSQL 17, Electric SQL, TanStack ecosystem
---

# AGENTS.md

Hoalu frontend react app.

## Tech Stack

- **Framework**: React 19 with React DOM 19
- **Runtime**: Bun (1.4.0)
- **Routing**: TanStack Router v1.170+ with file-based routing
- **Data Fetching**: TanStack Query v5.100+ with TanStack React DB v0.1+
- **Forms**: TanStack Form v1.33+ with Zod v4 validation
- **State Management**: Legendapp State v3 (`@legendapp/state` beta) observables for local state
- **Real-time Sync**:
  - TanStack DB 1.0.0-rc collections persisted in browser SQLite (`@tanstack/browser-db-sqlite-persistence` + wa-sqlite)
  - `@tanstack/electric-db-collection` v0.3.15 for reactive collections
  - `@tanstack/offline-transactions` — durable IndexedDB write outbox with retry
- **Styling**:
  - TailwindCSS v4.3+ with `@tailwindcss/vite`
  - shadcn/ui components via `@hoalu/ui` (~42 components)
- **UI Components**:
  - TipTap v3.11+ for rich text editing
  - Recharts for data visualization
  - TanStack Table v8+ and Virtual v3+ for lists
- **PWA**: Vite PWA plugin with workbox strategies
- **Dev Tools**: TanStack Query DevTools, Router DevTools, Form DevTools, React Query DevTools
- **Build Tool**: Vite v8+ with SWC for fast compilation
- **Hotkeys**: react-hotkeys-hook v5.3+
- **Sound Effects**: `@hoalu/sound` recipes, played through (`lib/sound-effects.ts`)
- **Haptics**: `web-haptics` library + custom `haptics-provider.tsx`
- **Fuzzy Search**: `@leeoniya/ufuzzy` for client-side search
- **Linting**: oxlint (no ESLint)

## Component Registry

- **Path Alias**: `#app/*` maps to `./src/*`
- **Build**: `vite build` / `vite` (dev)
- **Main Entry**: `src/main.tsx`
- **Key Files**:
  - `src/lib/api-client.ts` - hand-written wrapper over the Hono RPC client (170 lines; files, quick-entry parse, workspace summaries)
  - `src/lib/schema.ts` - Frontend type definitions & Zod schemas (167 lines)
  - `src/lib/auth-client.ts` - Better Auth client setup (workspaceClient plugin)
  - `src/lib/query-client.ts` - TanStack Query client setup
  - `src/lib/query-key-factory.ts` - Query key factory for all resources
  - `src/lib/queues/` - Background job queues (task, quick-expense, receipt-scan)
  - `src/lib/collections/persistence.ts` - Opens the browser SQLite database that backs collection persistence
  - `src/lib/read-model/` - The one read model: shared derived views + `deriveTransaction`/`deriveBill`/`deriveEventSpend`
  - `src/lib/offline/executor.ts` - Offline executor per workspace (outbox + mutation functions)
  - `src/lib/offline/mutation-fns.ts` - Row → API payload mapping and `awaitTxId` reconciliation
  - `src/lib/query-persistence.ts` - Persists session + workspace queries so an offline reload can boot
  - `src/lib/sound-effects.ts` - Named sound cues; the palette, engine and studio live in `@hoalu/sound`
  - `src/hooks/use-queue.ts` - Queue subscription hooks
  - `src/hooks/use-workspace.ts` - Workspace context hook (slug-based)
  - `src/hooks/use-receipt-scan.ts` - Receipt scanning hook
  - `src/services/query-options.ts` - Reusable query configs (239 lines)
  - `src/services/mutations.ts` - Mutation configurations (1088 lines)

### Frontend Components (`apps/app/src/components/`)

**Expenses (5 files):**

- `expense-list.tsx` - Virtualized list with TanStack Virtual
- `expense-content.tsx` - Individual list item component
- `expense-actions.tsx` - Create trigger (navigates to `/transactions/new?type=expense`), delete/duplicate actions
- `expense-filter-dropdown.tsx` - Filter controls (search, category, wallet, repeat, date)
- `use-expenses.ts` - Thin wrapper over `lib/read-model`'s `useExpenses` (exports SyncedExpense type)

**Categories (6 files):**

- `category-list.tsx` - Grouped list view (grouped by type, type filter)
- `category-create.tsx` - `/categories/new` page (accepts `?type=expense|income`)
- `category-edit.tsx` - `/$categoryId` page form
- `category-fields.tsx` - The shared card both pages render: emoji + name, type + colour pills, description
- `category-actions.tsx` - Search, J/K navigation, delete dialog, and the dialog-shaped quick-add used from another form's category picker
- `use-categories.ts` - Live queries and transformations

**Wallets (8 files):**

- `wallet-list.tsx` - Grouped list view (grouped by wallet type, status filter)
- `wallet-actions.tsx` - Delete dialog, row menu, `WalletIcon`
- `wallet-create.tsx` - `/wallets/new` page
- `wallet-edit.tsx` - `/$walletId` page form: owners and the in-use toggle appear here
- `wallet-fields.tsx` - The shared card both pages render: name, type + currency pills (+ owner, in use), description
- `wallet-form.ts` - Create/update payloads
- `wallet-badge.tsx` - Display component
- `use-wallets.ts` - Live queries

**Recurring Bills (8 files):**

- `recurring-bill-list.tsx` - List view
- `recurring-bill-details.tsx` - Detail panel: nav, archive/restore/delete header actions
- `recurring-bill-create.tsx` - `/recurring-bills/new` page (the create flow is a page, not a dialog)
- `recurring-bill-edit.tsx` - `/$billId` edit form, same card as create
- `recurring-bill-fields.tsx` - The shared card both pages render: title, hero amount, pill row, note
- `recurring-bill-form.ts` - `BillFormSchema`, cadence/day options, `toCreateBillPayload`
- `use-recurring-bills.ts` - Live queries

**Upcoming Bills (2 files):**

- `upcoming-bills-list.tsx` - Upcoming bills list
- `upcoming-bills-widget.tsx` - Dashboard widget

**Incomes (2 files):**

- `income-actions.tsx` - Create trigger (navigates to `/transactions/new?type=income`), delete/duplicate actions
- `use-incomes.ts` - Thin wrapper over `lib/read-model`'s `useIncomes` (exports SyncedIncome type)

**Events (9 files):**

- `event-list.tsx` - Event list
- `event-details.tsx` - `/$eventId` page: the editable card plus spent/remaining readouts and linked items
- `event-create.tsx` - `/events/new` page
- `event-edit.tsx` - Edit form behind `/$eventId`, same card as create
- `event-fields.tsx` - The shared card both pages render: title, budget figure, dates + status pills, note
- `event-form.ts` - `EventFormSchema`, status options, create/update payloads
- `event-actions.tsx` - Dialog-shaped create form (used from another form's event picker) + delete dialog
- `event-date-range.tsx` - Date range display
- `use-events.ts` - Live queries

**Transactions (6 files):**

- `transaction-layout.tsx` - Shared page layout (breadcrumb header, 2-col grid, section labels, borderless title input)
- `expense-form.tsx` - Create/Edit expense page forms (used by `/transactions/new` + `/transactions/$transactionId`)
- `income-form.tsx` - Create/Edit income page forms
- `transaction-attachments.tsx` - Right-column attachments (existing files grid + pending uploads + dropzone, expense only)
- `use-transactions.ts` - Combined expense/income transactions

**Forms (22 files):**

- `form.tsx` - TanStack Form wrapper with Zod validation
- `input.tsx`, `select.tsx`, `switch.tsx` - Basic form inputs
- `datepicker.tsx`, `datepicker-input.tsx` - Date selection
- `transaction-amount.tsx` - Currency input with formatting
- `select-category.tsx`, `select-with-search.tsx` - Enhanced select components
- `files.tsx` - File upload with drag-drop
- `color.tsx` - Color picker for categories
- Plus: receipt scanner, number-field, autocomplete, combobox, etc.

**Charts:**

- `use-dashboard-model.ts` - The one hook reading collections + filter observables; charts receive the memoized `DashboardModel` as props
- `expenses-overview.tsx` - Bar chart with Recharts (expenses/incomes tabs, category mode)
- `cash-flow-tiles.tsx` - Net / Incomes / Expenses / Transactions stat tiles, each with its own trend
- `category-breakdown.tsx` - Pie/donut chart for categories
- `date-range-picker.tsx` - Date range selector component
- `dashboard-date-filter.tsx` - Quick date filters (today, week, month, year)

The dashboard's own pipeline (range bucketing, period stats) lives in the deep pure module
`src/services/dashboard-model.ts`; the rows it receives are already decorated and FX-converted by
`lib/read-model`. Charts never assemble their own pipelines.

**Providers (6 files):**

- `dialog-provider.tsx` - Global dialog state management
- `ui-provider.tsx` - Theme provider and toast notifications
- `workspace-action-provider.tsx` - Workspace context menu actions
- `dashboard-action-provider.tsx` - Dashboard-level actions
- `haptics-provider.tsx` - WebHaptics haptic feedback provider

**Other:**

- `command-palette/` - Command palette with fuzzy search
- `layouts/` - Responsive layouts, sidebars, navigation (14 files)
- `data-table/` - Generic data table component
- `virtual-table/` - Virtualized table
- `quick-expenses/` - Quick expense entry
- `receipt/` - Receipt scanning components
- `charts/` - Chart components

## Architecture Patterns

### State Management with Legendapp State

**Location**: `apps/app/src/atoms/` (8 files)

Global UI state lives in `@legendapp/state` observables (suffixed `$`), read in components
via `useValue(...$)` from `@legendapp/state/react`:

```
atoms/
  categories.ts   - Category dialog state
  command-palette.ts - Command palette state
  dialogs.ts      - Global dialog state
  expenses.ts     - Draft, selected expense state
  filters.ts      - Date range + chart filters (selectDateRange$, customDateRange$, chartGroupBy$, ...)
  incomes.ts      - Draft income state
  redacted.ts     - Amount redaction toggle
  index.ts        - Re-exports
```

### Create-page round trip

A form that keeps a draft (the transaction forms: `draftExpense$` / `draftIncome$` in localStorage) can hand the user off to an entity's create page and get them back. The create page is opened with `?returnTo=transaction`, and on success it navigates to `/transactions/new` with the new id as a search param (`categoryId`, `eventId`, `recurringBillId`). The form applies that param **over** the draft, the last-used value and the default, so the round trip lands with the choice made and everything typed still there.

- Pickers expose this through `createAction="navigate"`; hosts **without** a draft (the edit pages, the bill form) leave it at `"dialog"` and keep the in-place dialog, because navigating away would discard their unsaved work.
- A created recurring bill brings its cadence back: the bill picker only lists bills of the current `repeat`, so `?recurringBillId=` sets `repeat` from the bill.
- Manually dropped attachments do not survive the trip (`useFilesUpload` holds them in component state); scanned receipts do (`scannedReceipts$` is a module observable).

### Scrolling

The two shells scroll different things: on desktop `SidebarInset` grows and the **window** scrolls; on mobile the shell is pinned (`fixed inset-0`) and an inner `<main data-slot="main-content">` scrolls. So nothing in a page may assume `window.scrollY` moves — a `useWindowVirtualizer` there renders offset 0 forever, tiles and load-more triggers included.

Anchor scroll work to a real element (`useVirtualizer` with `getScrollElement`, as the transaction table does) or to a viewport-relative `IntersectionObserver` sentinel, which already clips against every scrolling ancestor. `FileLoadMore` is the file page's example.

### Offline-first write path

Reads sync through Electric into TanStack DB collections persisted in browser SQLite. Writes never call the API directly from a component or hook:

1. `useLocalMutation` (`lib/offline/use-local-mutation.ts`) wraps `executor.createOfflineAction`. `prepare` adds client-generated ids, `onMutate` applies `collection.insert/update/delete` **synchronously**, `mutationFns` does the network call.
2. `lib/offline/mutation-fns.ts` maps a collection row (snake_case) to the API payload (camelCase), calls `honoClient.bff.*`, then awaits `awaitTxId`. It enters permanent failures as `NonRetriableError` (rollback) and everything else as `HttpError` (retry).
3. The executor is created per workspace in `lib/offline/executor.ts` and started by `openWorkspace` (`lib/workspace-bootstrap.ts`) from the `/_dashboard/$slug` loader — that call is what restores pending optimistic rows after a reload, so do not remove it.

Collections must stay handler-free (`onInsert`/`onUpdate`/`onDelete`): the executor supplies its own mutation function, so a handler would either never run or run twice. Adding a write means adding a named mutation function, not a handler.

Offline reload also depends on `lib/query-persistence.ts` (session + workspace queries) and `lib/collections/persistence.ts` (SQLite opened before any collection factory runs).

### Workspace boot

`lib/workspace-bootstrap.ts` is the only way into a workspace. `openWorkspace(slug)` opens SQLite before a collection can be built, runs the shell query, the four collection preloads and the three derived-view warmers, starts the executor, and returns one result the route renders from. No call site re-derives "can I show this workspace" from separate flags.

- `status: "unusable"` is the only case that redirects: no saved workspace details and no network. The loader toasts once and returns to the picker. Every other outcome renders the workspace — an offline reload with restored data is not a failure, so it must not toast or redirect.
- `shell` is `fresh` when the details were fetched this boot and `restored` when they came from the restored query cache. `collections` is `fresh` when the boot reached the server with no sync error, `restored` when the rows on screen are saved rows (offline, or a sync error with rows present), `unavailable` when there are none. `writes` is `durable` only when the offline outbox started on real storage, and `persistence` reports whether browser SQLite opened.
- The route shows a status strip for `collections: "restored" | "unavailable"`, `writes: "volatile"` and `persistence: "unavailable"`. A healthy boot renders nothing extra, and a degraded-but-usable one stays quiet in the toast layer.
- `main.tsx` starts `initPersistence()` without awaiting it so the first screen is not blocked; `openWorkspace` awaits that same promise. That ordering, not `main.tsx`, is what keeps the SQLite open off the navigation and ahead of every collection factory.

### Data Layer

**Query Key Factory** (`lib/query-key-factory.ts`):
Only the resources that still read over HTTP have keys: workspaceKeys, memberKeys, fileKeys, authKeys. Every expense, income, category, wallet, event and bill read goes through a collection, so their key factories are gone — do not reintroduce them, and do not add cache invalidation for a collection-backed write.

**Read model** (`lib/read-model/`):

`index.ts` owns the derived views and the hooks; `derive.ts` holds the pure derivations. Every
screen reads synced rows through this module — a hook never builds its own join, conversion or
memoised pipeline.

- Views are built once per workspace through `createDerivedViewCache` and shared: expenses,
  incomes, categories, wallets, events, bills and one workspace-wide FX-rate view. `preloadReadModel`
  warms the three the boot path needs. When a screen needs rows filtered by an id (an event's
  expenses, an event's bills), it reads the shared view and filters in memory — never `useLiveQuery`
  with a new query.
- One concept per hook (`useExpenses`, `useTransactions`, `useWallets`, `useBills`, `useEvents`,
  `useEventExpenses`, `useEventBills`, `useCategories`) plus `useReadContext`, which supplies the
  workspace currency, the browser's local day and the single FX index.
- Component `use-*.ts` files are thin aliases that keep their historical names
  (`useLiveQueryExpenses`, …) for their callers.
- FX has exactly one implementation: `@hoalu/finance/fx` (`buildFxRateIndex`, `convertAmount`,
  `sumConvertedAmounts`). The rate date is always injected by the read model — a transaction
  converts on its own day, a bill on its anchor day — never read from the clock inside the
  conversion. `convertedAmount` is `null` when no rate covers that day; sums treat `null` as 0.

**Collections** (`lib/collections/` - 9 files):

| File                           | Entity                    |
| ------------------------------ | ------------------------- |
| `expense.ts`                   | Expenses                  |
| `income.ts`                    | Incomes                   |
| `category.ts`                  | Categories                |
| `wallet.ts`                    | Wallets                   |
| `event.ts`                     | Events                    |
| `exchange-rate.ts`             | Exchange rates            |
| `recurring-bill.ts`            | Recurring bills           |
| `index.ts`                     | Centralized cleanup       |
| `create-collection-factory.ts` | Factory helper (63 lines) |

All collections use `@tanstack/electric-db-collection` with `@tanstack/react-db` and Zod validation schemas that coerce numeric fields.

**API Client** (`lib/api-client.ts`):
Uses `hono/client` `hc()` to create a typed RPC client:

- `baseURL: import.meta.env.PUBLIC_API_URL`
- `credentials: "include"` for cookie-based auth
- Uses `ApiRoutes` type from `@hoalu/api/types`
- Exports `honoClient` with BFF-prefixed routes (e.g. `honoClient.bff.expenses.$get`, `honoClient.bff.tasks.$get`)

### Zod Schema Patterns (actual ExpenseFormSchema)

```typescript
export const ExpenseFormSchema = z.object({
	title: z.string().min(1),
	description: z.optional(z.string()),
	transaction: z.object({
		value: z.number(),
		currency: z.string(),
	}),
	date: z.iso.datetime({ offset: true }),
	walletId: z.uuidv7(),
	categoryId: z.uuidv7(),
	repeat: RepeatSchema,
	recurringBillId: z.string().optional(),
	eventId: z.string().optional(),
	attachments: z.array(z.file()),
});
```

Note: `z.iso.datetime({ offset: true })` is used instead of `z.iso.datetime()`. The `transaction` field is a nested object with `value` + `currency`, not flat `amount` + `currency`.

### Hono RPC Client Types (BFF pattern)

```typescript
import type { InferRequestType, InferResponseType } from "hono/client";
import type { honoClient } from "#app/lib/api-client.ts";

export type ExpenseSchema = InferResponseType<
	typeof honoClient.bff.expenses.$get,
	200
>["data"][number];

export type ExpensePostSchema = InferRequestType<typeof honoClient.bff.expenses.$post>["json"];
```

### Workspace Hook

```typescript
import { getRouteApi } from "@tanstack/react-router";

const routeApi = getRouteApi("/_dashboard/$slug");

export function useWorkspace() {
	const { slug } = routeApi.useParams();
	const { data: workspace } = useSuspenseQuery(getWorkspaceDetailsOptions(slug));
	return workspace;
}
```
