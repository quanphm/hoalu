import { zeroDecimalCurrencies } from "@hoalu/countries";

import { calculateCrossRate, lookupExchangeRate } from "./exchange-rate.ts";

export interface FxRate {
	from: string;
	to: string;
	exchangeRate: number;
	inverseRate: number;
	/** First day the rate applies to; a full instant is read by its date part. */
	validFrom: string;
	/** Last day the rate applies to; a full instant is read by its date part. */
	validTo: string;
}

interface IndexedFxRate extends FxRate {
	validFromMs: number;
	validToMs: number;
}

export interface FxRateIndex {
	/** "FROM|TO" (bidirectional) → rates, date parts pre-parsed. */
	byPair: Map<string, IndexedFxRate[]>;
	/** to currency → rates, for the USD cross-rate legs. */
	byTo: Map<string, IndexedFxRate[]>;
}

export interface ConversionRequest {
	/** Minor units of `from` — cents, or the major unit for a zero-decimal currency. */
	amount: number;
	from: string;
	to: string;
	/** `yyyy-MM-dd` (or an instant, read by its date part) — the caller owns the policy. */
	date: string;
}

const zeroDecimalSet = new Set<string>(zeroDecimalCurrencies);

const DAY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})/;

function toDayMs(value: string): number {
	const match = DAY_PATTERN.exec(value);
	if (!match) return Number.NaN;
	return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

/**
 * Parse the rate validity windows once per rates change, so a screen full of
 * rows costs O(rows + rates) instead of re-parsing every window per row.
 */
export function buildFxRateIndex(rates: readonly FxRate[]): FxRateIndex {
	const byPair = new Map<string, IndexedFxRate[]>();
	const byTo = new Map<string, IndexedFxRate[]>();

	for (const rate of rates) {
		const indexed: IndexedFxRate = {
			...rate,
			validFromMs: toDayMs(rate.validFrom),
			validToMs: toDayMs(rate.validTo),
		};

		for (const key of [`${rate.from}|${rate.to}`, `${rate.to}|${rate.from}`]) {
			const list = byPair.get(key);
			if (list) list.push(indexed);
			else byPair.set(key, [indexed]);
		}

		const toList = byTo.get(rate.to);
		if (toList) toList.push(indexed);
		else byTo.set(rate.to, [indexed]);
	}

	return { byPair, byTo };
}

/**
 * Convert to the target currency in **major units**, or `null` when no rate covers
 * the given day. One conversion path for every screen: the rate date is always
 * supplied by the caller, never read from the clock here.
 */
export function convertAmount(
	index: FxRateIndex,
	{ amount, from, to, date }: ConversionRequest,
): number | null {
	const dayMs = toDayMs(date);
	if (Number.isNaN(dayMs)) return null;

	const rate = lookupExchangeRate(
		{
			findDirect: ([base, quote]) => {
				const match = index.byPair
					.get(`${base}|${quote}`)
					?.find((candidate) => candidate.validFromMs <= dayMs && dayMs <= candidate.validToMs);
				if (!match) return null;
				return {
					fromCurrency: match.from,
					toCurrency: match.to,
					exchangeRate: match.exchangeRate,
					inverseRate: match.inverseRate,
				};
			},
			findCrossRate: ([base, quote]) => {
				const usdToBase = index.byTo
					.get(base)
					?.find((candidate) => candidate.validFromMs <= dayMs && dayMs <= candidate.validToMs);
				const usdToQuote = index.byTo
					.get(quote)
					?.find((candidate) => candidate.validFromMs <= dayMs && dayMs <= candidate.validToMs);
				return calculateCrossRate({
					pair: [base, quote],
					usdToFrom: usdToBase,
					usdToTo: usdToQuote,
				});
			},
		},
		[from, to],
		date,
	);

	if (!rate) return null;

	const factor = zeroDecimalSet.has(from) ? 1 : 100;
	return (amount * rate.exchangeRate) / factor;
}

/** The one null policy for totals: a row with no rate contributes nothing. */
export function sumConvertedAmounts(rows: readonly { convertedAmount: number | null }[]): number {
	let total = 0;
	for (const row of rows) {
		total += row.convertedAmount ?? 0;
	}
	return total;
}
