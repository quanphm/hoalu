import { IndexedDBAdapter, startOfflineExecutor } from "@tanstack/offline-transactions";

import {
	categoryCollectionFactory,
	eventCollectionFactory,
	expenseCollectionFactory,
	incomeCollectionFactory,
	recurringBillCollectionFactory,
	walletCollectionFactory,
} from "#app/lib/collections/index.ts";
import { shouldRetryMutation } from "#app/lib/offline/errors.ts";
import {
	createMutationFns,
	type EntityAwaiters,
	type EntityCollections,
} from "#app/lib/offline/mutation-fns.ts";

const executorBySlug = new Map<string, ReturnType<typeof startOfflineExecutor>>();

const AWAIT_TX_ID_TIMEOUT_MS = 10_000;

/**
 * Electric can lag behind a successful write — after a reconnect the shape may
 * not have caught up within the timeout. The write is already on the server at
 * this point, so a missed txid must not fail (and retry) the mutation.
 */
function txWaiter(collection: {
	utils: { awaitTxId: (txid: number, timeout?: number) => Promise<unknown> };
}) {
	return async (txid: number) => {
		try {
			await collection.utils.awaitTxId(txid, AWAIT_TX_ID_TIMEOUT_MS);
		} catch (error) {
			console.warn("[offline] txid not observed within the timeout; the write is already applied", {
				txid,
				error,
			});
		}
	};
}

function createExecutor(slug: string) {
	const collections: EntityCollections = {
		expense: expenseCollectionFactory(slug),
		income: incomeCollectionFactory(slug),
		category: categoryCollectionFactory(slug),
		wallet: walletCollectionFactory(slug),
		event: eventCollectionFactory(slug),
		recurringBill: recurringBillCollectionFactory(slug),
	};

	const awaitTx: EntityAwaiters = {
		expense: txWaiter(collections.expense),
		income: txWaiter(collections.income),
		category: txWaiter(collections.category),
		wallet: txWaiter(collections.wallet),
		event: txWaiter(collections.event),
		recurringBill: txWaiter(collections.recurringBill),
	};

	const executor = startOfflineExecutor({
		collections,
		mutationFns: createMutationFns(slug, collections, awaitTx),
		shouldRetry: shouldRetryMutation,
		storage: new IndexedDBAdapter(`hoalu-offline-${slug}`),
		onStorageFailure: (diagnostic) => {
			console.warn("[offline] outbox storage unavailable:", diagnostic.message);
		},
		onUnknownMutationFn: (name) => {
			console.warn("[offline] dropping outbox entry for an unknown mutation:", name);
		},
	});

	void executor.waitForInit().catch((error: unknown) => {
		console.warn("[offline] executor failed to start:", error);
	});

	return executor;
}

export function getOfflineExecutor(slug: string) {
	const existing = executorBySlug.get(slug);
	if (existing) return existing;

	const executor = createExecutor(slug);
	executorBySlug.set(slug, executor);
	if (import.meta.env.DEV) {
		Object.assign(window, { __hoaluExecutor: executor });
	}
	return executor;
}

export async function disposeOfflineExecutor(slug: string) {
	const executor = executorBySlug.get(slug);
	if (!executor) return;
	executorBySlug.delete(slug);
	executor.dispose();
}

export async function disposeAllOfflineExecutors() {
	const slugs = Array.from(executorBySlug.keys());
	await Promise.all(slugs.map((slug) => disposeOfflineExecutor(slug)));
}
