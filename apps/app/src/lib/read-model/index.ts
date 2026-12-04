import { buildFxRateIndex, type FxRate, type FxRateIndex } from "@hoalu/finance/fx";
import { count, createLiveQueryCollection, eq, useLiveQuery } from "@tanstack/react-db";
import type { Collection, NonSingleResult } from "@tanstack/react-db";
import { useMemo } from "react";

import { useWorkspace } from "#app/hooks/use-workspace.ts";
import { createDerivedViewCache } from "#app/lib/collections/derived-view-cache.ts";
import {
	categoryCollectionFactory,
	eventCollectionFactory,
	exchangeRateCollectionFactory,
	expenseCollectionFactory,
	incomeCollectionFactory,
	recurringBillCollectionFactory,
	walletCollectionFactory,
} from "#app/lib/collections/index.ts";
import {
	deriveBill,
	deriveEventSpend,
	deriveEventWithSpend,
	deriveTransaction,
	localToday,
	type ReadContext,
} from "#app/lib/read-model/derive.ts";

import type { WalletSchema } from "#app/lib/schema.ts";

/**
 * The read model: every screen reads synced rows through one derivation step.
 *
 * Views are built once per workspace and shared, `useReadContext` supplies the
 * workspace currency, the single FX index and the browser's local day, and the
 * `derive*` functions in `derive.ts` are pure. No screen joins, converts or
 * memoises on its own.
 */

function buildExpensesView(slug: string) {
	return createLiveQueryCollection({
		startSync: true,
		query: (q) =>
			q
				.from({ expense: expenseCollectionFactory(slug) })
				.innerJoin({ wallet: walletCollectionFactory(slug) }, ({ expense, wallet }) =>
					eq(expense.wallet_id, wallet.id),
				)
				.leftJoin({ category: categoryCollectionFactory(slug) }, ({ expense, category }) =>
					eq(expense.category_id, category.id),
				)
				.orderBy(({ expense }) => expense.date, "desc")
				.orderBy(({ expense }) => expense.amount, "desc")
				.select(({ expense, wallet, category }) => ({
					...expense,
					wallet: {
						id: wallet.id,
						name: wallet.name,
						description: wallet.description,
						currency: wallet.currency,
						type: wallet.type,
						isActive: wallet.is_active,
					},
					category: {
						id: category?.id,
						name: category?.name,
						description: category?.description,
						color: category?.color,
					},
				})),
	});
}

function buildIncomesView(slug: string) {
	return createLiveQueryCollection({
		startSync: true,
		query: (q) =>
			q
				.from({ income: incomeCollectionFactory(slug) })
				.innerJoin({ wallet: walletCollectionFactory(slug) }, ({ income, wallet }) =>
					eq(income.wallet_id, wallet.id),
				)
				.leftJoin({ category: categoryCollectionFactory(slug) }, ({ income, category }) =>
					eq(income.category_id, category.id),
				)
				.orderBy(({ income }) => income.date, "desc")
				.orderBy(({ income }) => income.amount, "desc")
				.select(({ income, wallet, category }) => ({
					...income,
					wallet: {
						id: wallet.id,
						name: wallet.name,
						description: wallet.description,
						currency: wallet.currency,
						type: wallet.type,
						isActive: wallet.is_active,
					},
					category: {
						id: category?.id,
						name: category?.name,
						description: category?.description,
						color: category?.color,
					},
				})),
	});
}

function buildCategoriesView(slug: string) {
	return createLiveQueryCollection({
		startSync: true,
		query: (q) =>
			q.from({ category: categoryCollectionFactory(slug) }).select(({ category }) => ({
				id: category.id,
				name: category.name,
				description: category.description,
				color: category.color,
				type: category.type,
			})),
	});
}

function buildWalletsView(slug: string) {
	return createLiveQueryCollection({
		startSync: true,
		query: (q) =>
			q
				.from({ wallet: walletCollectionFactory(slug) })
				.leftJoin({ expense: expenseCollectionFactory(slug) }, ({ wallet, expense }) =>
					eq(wallet.id, expense.wallet_id),
				)
				.groupBy(({ wallet }) => [
					wallet.id,
					wallet.name,
					wallet.description,
					wallet.currency,
					wallet.type,
					wallet.is_active,
					wallet.owner_id,
					wallet.created_at,
				])
				.select(({ wallet }) => ({
					id: wallet.id,
					name: wallet.name,
					description: wallet.description,
					currency: wallet.currency,
					type: wallet.type,
					isActive: wallet.is_active,
					ownerId: wallet.owner_id,
					createdAt: wallet.created_at,
					total: count(wallet.id),
				})),
	});
}

function buildEventsView(slug: string) {
	return createLiveQueryCollection({
		startSync: true,
		query: (q) =>
			q
				.from({ event: eventCollectionFactory(slug) })
				.orderBy(({ event }) => event.created_at, "desc")
				.select(({ event }) => ({ ...event })),
	});
}

function buildBillsView(slug: string) {
	return createLiveQueryCollection({
		startSync: true,
		query: (q) =>
			q
				.from({ bill: recurringBillCollectionFactory(slug) })
				.innerJoin({ wallet: walletCollectionFactory(slug) }, ({ bill, wallet }) =>
					eq(bill.wallet_id, wallet.id),
				)
				.leftJoin({ category: categoryCollectionFactory(slug) }, ({ bill, category }) =>
					eq(bill.category_id, category.id),
				)
				.orderBy(({ bill }) => bill.created_at, "desc")
				.select(({ bill, wallet, category }) => ({
					...bill,
					wallet_name: wallet.name,
					wallet_type: wallet.type,
					category_name: category?.name ?? null,
					category_color: category?.color ?? null,
				})),
	});
}

function buildFxRatesView() {
	return createLiveQueryCollection({
		startSync: true,
		query: (q) =>
			q.from({ fxRate: exchangeRateCollectionFactory() }).select(({ fxRate }) => ({
				from: fxRate.from_currency,
				to: fxRate.to_currency,
				exchangeRate: fxRate.exchange_rate,
				inverseRate: fxRate.inverse_rate,
				validFrom: fxRate.valid_from,
				validTo: fxRate.valid_to,
			})),
	});
}

const expenseViews = createDerivedViewCache(buildExpensesView);
const incomeViews = createDerivedViewCache(buildIncomesView);
const categoryViews = createDerivedViewCache(buildCategoriesView);
const walletViews = createDerivedViewCache(buildWalletsView);
const eventViews = createDerivedViewCache(buildEventsView);
const billViews = createDerivedViewCache(buildBillsView);
const fxRateViews = createDerivedViewCache(buildFxRatesView);

const FX_RATE_KEY = "workspace-currency";

const getExpensesView = (slug: string) => expenseViews.get(slug);
const getIncomesView = (slug: string) => incomeViews.get(slug);
const getCategoriesView = (slug: string) => categoryViews.get(slug);
const getWalletsView = (slug: string) => walletViews.get(slug);
const getEventsView = (slug: string) => eventViews.get(slug);
const getBillsView = (slug: string) => billViews.get(slug);
const getFxRatesView = () => fxRateViews.get(FX_RATE_KEY);

export function preloadReadModel(slug: string) {
	void getExpensesView(slug).preload();
	void getWalletsView(slug).preload();
	void getBillsView(slug).preload();
}

export function clearReadModelViews(slug?: string) {
	if (slug) {
		expenseViews.delete(slug);
		incomeViews.delete(slug);
		categoryViews.delete(slug);
		walletViews.delete(slug);
		eventViews.delete(slug);
		billViews.delete(slug);
		return;
	}

	expenseViews.clear();
	incomeViews.clear();
	categoryViews.clear();
	walletViews.clear();
	eventViews.clear();
	billViews.clear();
	fxRateViews.clear();
}

let cachedRates: readonly FxRate[] | null = null;
let cachedIndex: FxRateIndex | null = null;

function fxRateIndex(rates: readonly FxRate[]): FxRateIndex {
	if (cachedIndex && cachedRates === rates) return cachedIndex;
	cachedRates = rates;
	cachedIndex = buildFxRateIndex(rates);
	return cachedIndex;
}

export function useReadRows<
	TResult extends object,
	TKey extends string | number,
	TUtils extends Record<string, unknown>,
>(view: Collection<TResult, TKey, TUtils> & NonSingleResult): TResult[] {
	const { data } = useLiveQuery(view);
	return data ?? [];
}

export function useReadContext(): ReadContext {
	const {
		metadata: { currency },
	} = useWorkspace();
	const rates = useReadRows(getFxRatesView());
	const fx = useMemo(() => fxRateIndex(rates), [rates]);
	const today = localToday();

	return useMemo(() => ({ currency, fx, today }), [currency, fx, today]);
}

export function useExpenses() {
	const workspace = useWorkspace();
	const rows = useReadRows(getExpensesView(workspace.slug));
	const context = useReadContext();

	return useMemo(() => rows.map((row) => deriveTransaction(row, context)), [rows, context]);
}

export function useIncomes() {
	const workspace = useWorkspace();
	const rows = useReadRows(getIncomesView(workspace.slug));
	const context = useReadContext();

	return useMemo(() => rows.map((row) => deriveTransaction(row, context)), [rows, context]);
}

export function useTransactions() {
	const expenses = useExpenses();
	const incomes = useIncomes();

	return useMemo(() => ({ expenses, incomes }), [expenses, incomes]);
}

export function useCategories() {
	const workspace = useWorkspace();
	return useReadRows(getCategoriesView(workspace.slug));
}

export function useWallets(): WalletSchema[] {
	const workspace = useWorkspace();
	const rows = useReadRows(getWalletsView(workspace.slug));

	const owners = useMemo(() => {
		const map = new Map<string, WalletSchema["owner"]>();
		for (const member of workspace.members) {
			map.set(member.userId, {
				id: member.user.id,
				publicId: member.user.publicId,
				name: member.user.name,
				email: member.user.email,
				image: member.user.image ?? null,
			});
		}
		return map;
	}, [workspace.members]);

	return useMemo(
		() =>
			rows
				.map((wallet) => ({
					id: wallet.id,
					name: wallet.name,
					description: wallet.description,
					currency: wallet.currency,
					type: wallet.type,
					isActive: wallet.isActive,
					createdAt: wallet.createdAt,
					owner: owners.get(wallet.ownerId) ?? {
						id: wallet.ownerId,
						publicId: "",
						name: "Unknown",
						email: "",
						image: null,
					},
					total: wallet.total,
				}))
				.sort((a, b) => b.total - a.total),
		[rows, owners],
	);
}

export function useBills(options?: { activeOnly?: boolean }) {
	const workspace = useWorkspace();
	const rows = useReadRows(getBillsView(workspace.slug));
	const context = useReadContext();
	const activeOnly = options?.activeOnly ?? false;

	return useMemo(() => {
		const bills = rows.map((row) => deriveBill(row, context));
		return activeOnly ? bills.filter((bill) => bill.is_active) : bills;
	}, [rows, context, activeOnly]);
}

export function useBillPayments() {
	const workspace = useWorkspace();
	const rows = useReadRows(getExpensesView(workspace.slug));
	const context = useReadContext();

	return useMemo(
		() =>
			rows
				.filter((expense) => expense.recurring_bill_id !== null)
				.map((expense) => deriveTransaction(expense, context)),
		[rows, context],
	);
}

export function useEvents() {
	const workspace = useWorkspace();
	const rows = useReadRows(getEventsView(workspace.slug));
	const expenses = useReadRows(getExpensesView(workspace.slug));
	const context = useReadContext();

	return useMemo(() => {
		const spendByEvent = deriveEventSpend(expenses, context);
		return rows.map((event) => deriveEventWithSpend(event, spendByEvent));
	}, [rows, expenses, context]);
}

export function useEventExpenses(eventId: string) {
	const workspace = useWorkspace();
	const rows = useReadRows(getExpensesView(workspace.slug));
	const context = useReadContext();

	return useMemo(
		() =>
			rows
				.filter((expense) => expense.event_id === eventId)
				.sort((a, b) =>
					a.date === b.date
						? a.created_at.localeCompare(b.created_at)
						: b.date.localeCompare(a.date),
				)
				.map((expense) => deriveTransaction(expense, context)),
		[rows, context, eventId],
	);
}

export function useEventBills(eventId: string) {
	const workspace = useWorkspace();
	const rows = useReadRows(getBillsView(workspace.slug));
	const context = useReadContext();

	return useMemo(
		() => rows.filter((bill) => bill.event_id === eventId).map((bill) => deriveBill(bill, context)),
		[rows, context, eventId],
	);
}

export type { ReadContext } from "#app/lib/read-model/derive.ts";
