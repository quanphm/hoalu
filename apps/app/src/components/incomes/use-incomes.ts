import { useIncomes } from "#app/lib/read-model/index.ts";

export function useLiveQueryIncomes() {
	return useIncomes();
}

export type SyncedIncomes = ReturnType<typeof useLiveQueryIncomes>;
export type SyncedIncome = SyncedIncomes[number];
