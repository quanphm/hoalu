import { datetime } from "@hoalu/datetime/datetime";
import { convertAmount, type FxRateIndex } from "@hoalu/finance/fx";
import { monetary } from "@hoalu/finance/monetary";

/**
 * Everything a derivation needs beyond its rows. The FX index is built once per
 * rates change; `today` is the browser's local day, never the server's.
 */
export interface ReadContext {
	currency: string;
	fx: FxRateIndex;
	today: string;
}

/**
 * The browser's local calendar date — the user's "today", unlike the server's
 * UTC one. Injected rather than read inside a derivation so the pure functions
 * stay pure.
 */
export function localToday(): string {
	return datetime.format(new Date(), "yyyy-MM-dd");
}

export interface TransactionLike {
	amount: unknown;
	currency: string;
	date: string;
}

/**
 * The one transaction derivation: local calendar day, display units in the
 * source currency, and the workspace-currency amount converted on the day the
 * transaction happened. `convertedAmount` is `null` when no rate covers that day.
 */
export function deriveTransaction<T extends TransactionLike>(row: T, context: ReadContext) {
	const realAmount = Number(row.amount);
	const date = datetime.format(row.date, "yyyy-MM-dd");

	return {
		...row,
		date,
		amount: monetary.fromRealAmount(realAmount, row.currency),
		realAmount,
		convertedAmount: convertAmount(context.fx, {
			amount: realAmount,
			from: row.currency,
			to: context.currency,
			date,
		}),
	};
}

export interface EventLike {
	id: string;
	budget: unknown;
	budget_currency: string;
}

export interface EventExpenseLike extends TransactionLike {
	event_id: string | null;
}

/**
 * Per-event spend in the workspace currency, converted on each expense's day —
 * the same function the event detail rows use for their own amounts.
 */
export function deriveEventSpend(
	expenses: readonly EventExpenseLike[],
	context: ReadContext,
): Map<string, number> {
	const totals = new Map<string, number>();

	for (const expense of expenses) {
		if (!expense.event_id) continue;
		const converted = convertAmount(context.fx, {
			amount: Number(expense.amount),
			from: expense.currency,
			to: context.currency,
			date: datetime.format(expense.date, "yyyy-MM-dd"),
		});
		totals.set(expense.event_id, (totals.get(expense.event_id) ?? 0) + (converted ?? 0));
	}

	return totals;
}

export function deriveEventWithSpend<T extends EventLike>(
	event: T,
	spendByEvent: Map<string, number>,
) {
	return {
		...event,
		totalSpent: spendByEvent.get(event.id) ?? 0,
		budget: monetary.fromRealAmount(Number(event.budget), event.budget_currency),
		realBudget: Number(event.budget),
	};
}

export interface BillLike {
	amount: unknown;
	currency: string;
	anchor_date: string | null;
}

/** Bills convert on their anchor day — the day the recurrence starts. */
export function deriveBill<T extends BillLike>(bill: T, context: ReadContext) {
	const realAmount = Number(bill.amount);
	const date = (bill.anchor_date ?? context.today).slice(0, 10);

	return {
		...bill,
		amount: monetary.fromRealAmount(realAmount, bill.currency),
		realAmount,
		convertedAmount: convertAmount(context.fx, {
			amount: realAmount,
			from: bill.currency,
			to: context.currency,
			date,
		}),
	};
}
