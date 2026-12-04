import { honoClient } from "#app/lib/api-client.ts";
import {
	categoryCollectionFactory,
	eventCollectionFactory,
	expenseCollectionFactory,
	incomeCollectionFactory,
	recurringBillCollectionFactory,
	walletCollectionFactory,
} from "#app/lib/collections/index.ts";
import {
	asNumber,
	asOptionalText,
	asText,
	defineEntity,
	type AwaitTx,
	type EntityContext,
	type MutationTransaction,
} from "#app/lib/offline/define-entity.ts";

import type {
	CategoryCollectionItem,
	EventCollectionItem,
	ExpenseCollectionItem,
	IncomeCollectionItem,
	RecurringBillCollectionItem,
	WalletCollectionItem,
} from "#app/lib/collections/index.ts";

type MutationFn = (params: MutationTransaction) => Promise<void>;

function expenseBody(row: ExpenseCollectionItem) {
	return {
		id: asText(row.id),
		publicId: asOptionalText(row.public_id),
		title: asText(row.title),
		description: asOptionalText(row.description),
		amount: asNumber(row.amount),
		currency: asText(row.currency),
		repeat: asText(row.repeat) || "one-time",
		date: asOptionalText(row.date),
		walletId: asText(row.wallet_id),
		categoryId: asOptionalText(row.category_id),
		recurringBillId: asOptionalText(row.recurring_bill_id),
		eventId: asOptionalText(row.event_id),
	};
}

function incomeBody(row: IncomeCollectionItem) {
	return {
		id: asText(row.id),
		publicId: asOptionalText(row.public_id),
		title: asText(row.title),
		description: asOptionalText(row.description),
		amount: asNumber(row.amount),
		currency: asText(row.currency),
		repeat: asText(row.repeat) || "one-time",
		date: asOptionalText(row.date),
		walletId: asText(row.wallet_id),
		categoryId: asOptionalText(row.category_id),
	};
}

function categoryBody(row: CategoryCollectionItem) {
	return {
		id: asText(row.id),
		name: asText(row.name),
		description: asOptionalText(row.description),
		color: asText(row.color) || "gray",
		type: asText(row.type) || "expense",
	};
}

function walletBody(row: WalletCollectionItem) {
	return {
		id: asText(row.id),
		name: asText(row.name),
		description: asOptionalText(row.description),
		currency: asText(row.currency),
		type: asText(row.type),
		// The mutation row is untyped; only an explicit `false` retires it.
		// oxlint-disable-next-line typescript/no-unnecessary-boolean-literal-compare
		isActive: row.is_active !== false,
	};
}

function eventBody(row: EventCollectionItem) {
	return {
		id: asText(row.id),
		publicId: asOptionalText(row.public_id),
		title: asText(row.title),
		description: asOptionalText(row.description),
		startDate: asOptionalText(row.start_date),
		endDate: asOptionalText(row.end_date),
		budget: row.budget === null || row.budget === undefined ? undefined : asNumber(row.budget),
		currency: asText(row.budget_currency),
		status: asText(row.status) || "open",
	};
}

function recurringBillBody(row: RecurringBillCollectionItem) {
	return {
		id: asText(row.id),
		publicId: asOptionalText(row.public_id),
		title: asText(row.title),
		description: asOptionalText(row.description),
		amount: asNumber(row.amount),
		currency: asText(row.currency),
		repeat: asText(row.repeat) || "monthly",
		anchorDate: asOptionalText(row.anchor_date),
		dueDay: row.due_day === null || row.due_day === undefined ? undefined : asNumber(row.due_day),
		dueMonth:
			row.due_month === null || row.due_month === undefined ? undefined : asNumber(row.due_month),
		walletId: asText(row.wallet_id),
		categoryId: asOptionalText(row.category_id),
		eventId: asOptionalText(row.event_id),
		workspaceId: asText(row.workspace_id),
		// The mutation row is untyped; only an explicit `false` retires it.
		// oxlint-disable-next-line typescript/no-unnecessary-boolean-literal-compare
		isActive: row.is_active !== false,
	};
}

const ENTITY_KEYS = ["expense", "income", "category", "wallet", "event", "recurringBill"] as const;

export type EntityKey = (typeof ENTITY_KEYS)[number];

export const ENTITIES = {
	expense: defineEntity({
		mutationFn: "saveExpense",
		collection: expenseCollectionFactory,
		fields: {
			title: "title",
			description: "description",
			amount: "amount",
			currency: "currency",
			repeat: "repeat",
			date: "date",
			wallet_id: "walletId",
			category_id: "categoryId",
			recurring_bill_id: "recurringBillId",
			event_id: "eventId",
		},
		body: expenseBody,
		route: { post: honoClient.bff.expenses.$post, item: honoClient.bff.expenses[":id"] },
	}),
	income: defineEntity({
		mutationFn: "saveIncome",
		collection: incomeCollectionFactory,
		fields: {
			title: "title",
			description: "description",
			amount: "amount",
			currency: "currency",
			repeat: "repeat",
			date: "date",
			wallet_id: "walletId",
			category_id: "categoryId",
		},
		body: incomeBody,
		route: { post: honoClient.bff.incomes.$post, item: honoClient.bff.incomes[":id"] },
	}),
	category: defineEntity({
		mutationFn: "saveCategory",
		collection: categoryCollectionFactory,
		fields: {
			name: "name",
			description: "description",
			color: "color",
			type: "type",
		},
		body: categoryBody,
		route: { post: honoClient.bff.categories.$post, item: honoClient.bff.categories[":id"] },
	}),
	wallet: defineEntity({
		mutationFn: "saveWallet",
		collection: walletCollectionFactory,
		fields: {
			name: "name",
			description: "description",
			currency: "currency",
			type: "type",
			is_active: "isActive",
		},
		body: walletBody,
		route: { post: honoClient.bff.wallets.$post, item: honoClient.bff.wallets[":id"] },
	}),
	event: defineEntity({
		mutationFn: "saveEvent",
		collection: eventCollectionFactory,
		fields: {
			title: "title",
			description: "description",
			start_date: "startDate",
			end_date: "endDate",
			budget: "budget",
			budget_currency: "currency",
			status: "status",
		},
		body: eventBody,
		route: { post: honoClient.bff.events.$post, item: honoClient.bff.events[":id"] },
	}),
	recurringBill: defineEntity({
		mutationFn: "saveRecurringBill",
		collection: recurringBillCollectionFactory,
		fields: {
			title: "title",
			description: "description",
			amount: "amount",
			currency: "currency",
			repeat: "repeat",
			anchor_date: "anchorDate",
			due_day: "dueDay",
			due_month: "dueMonth",
			wallet_id: "walletId",
			category_id: "categoryId",
			event_id: "eventId",
			is_active: "isActive",
		},
		body: recurringBillBody,
		route: {
			post: honoClient.bff["recurring-bills"].$post,
			item: honoClient.bff["recurring-bills"][":id"],
		},
	}),
} as const satisfies Record<EntityKey, unknown>;

export type EntityCollections = {
	[K in EntityKey]: ReturnType<(typeof ENTITIES)[K]["collection"]>;
};

export type EntityAwaiters = Record<EntityKey, AwaitTx>;

// Object.fromEntries cannot retain the tuple's keys; the source is keyed by EntityKey.
// oxlint-disable-next-line typescript/no-unsafe-type-assertion
const entityMutationFns = Object.fromEntries(
	ENTITY_KEYS.map((key) => [key, ENTITIES[key].mutationFn]),
) as { [K in EntityKey]: (typeof ENTITIES)[K]["mutationFn"] };

export const MUTATION_FNS = {
	...entityMutationFns,
	setupRecurringBill: "setupRecurringBill",
} as const;

async function setupRecurringBill(
	{ transaction }: MutationTransaction,
	collections: EntityCollections,
	contextFor: (key: EntityKey) => EntityContext,
) {
	const billMutation = transaction.mutations.find(
		(mutation) => mutation.collection.id === collections.recurringBill.id,
	);
	if (!billMutation) return;

	await ENTITIES.recurringBill.run(
		{ transaction: { mutations: [billMutation] } },
		contextFor("recurringBill"),
	);

	const expenseMutation = transaction.mutations.find(
		(mutation) => mutation.collection.id === collections.expense.id,
	);
	if (!expenseMutation) return;

	await ENTITIES.expense.run(
		{ transaction: { mutations: [expenseMutation] } },
		contextFor("expense"),
	);
}

export function createMutationFns(
	slug: string,
	collections: EntityCollections,
	awaitTx: EntityAwaiters,
): Record<string, MutationFn> {
	const query = { workspaceIdOrSlug: slug };
	const contextFor = (key: EntityKey): EntityContext => ({ query, awaitTx: awaitTx[key] });

	const mutationFns: Record<string, MutationFn> = Object.fromEntries(
		ENTITY_KEYS.map((key) => [
			ENTITIES[key].mutationFn,
			(params: MutationTransaction) => ENTITIES[key].run(params, contextFor(key)),
		]),
	);

	mutationFns[MUTATION_FNS.setupRecurringBill] = (params: MutationTransaction) =>
		setupRecurringBill(params, collections, contextFor);

	return mutationFns;
}
