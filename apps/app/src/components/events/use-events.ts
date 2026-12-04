import { useEventBills, useEventExpenses, useEvents } from "#app/lib/read-model/index.ts";

export function useLiveQueryEvents() {
	return useEvents();
}

export type SyncedEvent = ReturnType<typeof useLiveQueryEvents>[number];
export type SyncedEvents = ReturnType<typeof useLiveQueryEvents>;

/**
 * Expenses filtered by event_id — for the event detail page. Same derivation as
 * the transactions list, so every row carries the converted amount the event
 * total was summed from.
 */
export function useLiveQueryEventExpenses(eventId: string) {
	return useEventExpenses(eventId);
}

export type SyncedEventExpense = ReturnType<typeof useLiveQueryEventExpenses>[number];

/**
 * Recurring bills filtered by event_id — for the event detail page.
 */
export function useLiveQueryEventRecurringBills(eventId: string) {
	return useEventBills(eventId);
}

export type SyncedEventBill = ReturnType<typeof useLiveQueryEventRecurringBills>[number];
