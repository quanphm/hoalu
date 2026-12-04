import { useExpenses } from "#app/lib/read-model/index.ts";

export function useLiveQueryExpenses() {
	return useExpenses();
}

type SyncedExpenses = ReturnType<typeof useLiveQueryExpenses>;
export type SyncedExpense = SyncedExpenses[number];
