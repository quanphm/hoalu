import { describe, expect, test } from "bun:test";

import { buildFxRateIndex, convertAmount, sumConvertedAmounts } from "./fx.ts";

const RATES = [
	{
		from: "USD",
		to: "VND",
		exchangeRate: 25_000,
		inverseRate: 0.00004,
		validFrom: "2026-01-01",
		validTo: "2026-12-31",
	},
	{
		from: "USD",
		to: "SGD",
		exchangeRate: 1.25,
		inverseRate: 0.8,
		validFrom: "2026-01-01",
		validTo: "2026-12-31",
	},
	{
		from: "USD",
		to: "USD",
		exchangeRate: 1,
		inverseRate: 1,
		validFrom: "1990-01-01",
		validTo: "2999-01-01",
	},
];

const index = buildFxRateIndex(RATES);

describe("convertAmount", () => {
	test("returns null when no rate exists for the pair", () => {
		expect(
			convertAmount(index, { amount: 10_000, from: "JPY", to: "VND", date: "2026-03-01" }),
		).toBe(null);
	});

	test("returns null when the rate does not cover the day", () => {
		expect(
			convertAmount(index, { amount: 10_000, from: "USD", to: "VND", date: "2025-12-31" }),
		).toBe(null);
	});

	test("converts by a direct rate", () => {
		expect(
			convertAmount(index, { amount: 10_000, from: "USD", to: "VND", date: "2026-03-01" }),
		).toBe(2_500_000);
	});

	test("converts by the inverse of a direct rate", () => {
		expect(
			convertAmount(index, { amount: 2_500_000, from: "VND", to: "USD", date: "2026-03-01" }),
		).toBeCloseTo(100, 10);
	});

	test("converts by a cross rate through USD", () => {
		expect(
			convertAmount(index, { amount: 10_000, from: "SGD", to: "VND", date: "2026-03-01" }),
		).toBe(2_000_000);
	});

	test("keeps a zero-decimal source currency in major units", () => {
		expect(
			convertAmount(index, { amount: 2_500_000, from: "VND", to: "USD", date: "2026-03-01" }),
		).toBeCloseTo(100, 10);
		expect(
			convertAmount(index, { amount: 2_500_000, from: "VND", to: "VND", date: "2026-03-01" }),
		).toBe(2_500_000);
	});

	test("reads a full instant by its date part", () => {
		expect(
			convertAmount(index, {
				amount: 10_000,
				from: "USD",
				to: "VND",
				date: "2026-03-01T23:30:00.000Z",
			}),
		).toBe(2_500_000);
	});
});

describe("sumConvertedAmounts", () => {
	test("a missing rate contributes nothing", () => {
		expect(
			sumConvertedAmounts([
				{ convertedAmount: 5 },
				{ convertedAmount: null },
				{ convertedAmount: 2.5 },
			]),
		).toBe(7.5);
	});
});
