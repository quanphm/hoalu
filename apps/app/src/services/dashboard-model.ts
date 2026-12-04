import { datetime } from "@hoalu/datetime/datetime";
import { sumConvertedAmounts } from "@hoalu/finance/fx";

import {
	calculateComparisonDateRange,
	calculateDateRange,
	generateDailyDataForRange,
	generateDailyDataWithZeros,
	generateMTDDataWithZeros,
	getComparisonPeriodText,
	getStartOfWeek,
	groupDataByMonth,
	isMonthBasedRange,
} from "#app/helpers/date-range.ts";
import {
	calculatePercentageChange,
	type PercentageChange,
} from "#app/helpers/percentage-change.ts";

import type { ChartGroupBy, CustomDateRange, PredefinedDateRange } from "#app/atoms/filters.ts";
import type { ColorSchema } from "@hoalu/schema/schema";

/**
 * Dashboard model — the single read pipeline between the read model and charts.
 *
 * Owns:
 * - range series (one bucketing + zero-fill dispatch, honoring `chartGroupBy$`)
 * - period stats (pure aggregation + comparison)
 *
 * Rows arrive already converted by `lib/read-model`; FX lives in `@hoalu/finance/fx`.
 * Global observable reads are confined to `use-dashboard-model.ts`; everything here is pure.
 */

// ---------------------------------------------------------------------------
// Transactions over a range
// ---------------------------------------------------------------------------

/** Minimal row shape the model derives from. SyncedExpense/SyncedIncome satisfy it. */
interface DashboardRow {
	date: string;
	convertedAmount: number | null;
	category?: { id?: string | undefined } | undefined;
}

export interface RangeSelection {
	dateRange: PredefinedDateRange;
	customRange?: CustomDateRange | null;
	groupBy?: ChartGroupBy;
}

function filterRowsByRange<T extends DashboardRow>(
	rows: T[],
	dateRange: PredefinedDateRange,
	customRange?: CustomDateRange | null,
): T[] {
	const range = calculateDateRange(dateRange, customRange);
	if (!range) return rows;
	const { startDate, endDate } = range;

	return rows.filter((row) => {
		const rowDate = datetime.parse(row.date, "yyyy-MM-dd", new Date());
		return rowDate >= startDate && rowDate <= endDate;
	});
}

// ---------------------------------------------------------------------------
// Series (bucketing + zero-fill)
// ---------------------------------------------------------------------------

export interface SeriesPoint {
	date: string;
	value: number;
	isMonthly?: boolean;
}

export type SeriesBucket = "day" | "month";

export interface DateValue {
	date: string;
	value: number;
}

/**
 * The one bucketing dispatch. Every time-series chart derives its x-axis here,
 * so charts cannot disagree on grouping (custom range + group-by month included).
 */
export function seriesForRange(
	sourceData: DateValue[],
	selection: RangeSelection,
): { bucket: SeriesBucket; points: SeriesPoint[] } {
	const { dateRange, customRange, groupBy = "date" } = selection;
	const today = new Date();

	if (dateRange === "ytd") {
		return { bucket: "month", points: groupDataByMonth(sourceData, true) };
	}
	if (dateRange === "all") {
		return { bucket: "month", points: groupDataByMonth(sourceData, false) };
	}
	if (isMonthBasedRange(dateRange)) {
		return { bucket: "month", points: groupDataByMonth(sourceData, false) };
	}
	if (dateRange === "mtd") {
		return { bucket: "day", points: generateMTDDataWithZeros(sourceData) };
	}
	if (dateRange === "wtd") {
		const startOfWeek = getStartOfWeek(today, 1);
		const endOfWeek = datetime.endOfDay(today);
		return { bucket: "day", points: generateDailyDataForRange(sourceData, startOfWeek, endOfWeek) };
	}
	if (dateRange === "custom" && customRange) {
		if (groupBy === "month") {
			return { bucket: "month", points: groupDataByMonth(sourceData, false) };
		}
		const startDate = datetime.startOfDay(customRange.from);
		const endDate = datetime.endOfDay(customRange.to);
		return { bucket: "day", points: generateDailyDataForRange(sourceData, startDate, endDate) };
	}
	if (dateRange === "7" || dateRange === "30" || dateRange === "90") {
		const days = parseInt(dateRange, 10);
		return { bucket: "day", points: generateDailyDataWithZeros(sourceData, days) };
	}
	return { bucket: "day", points: generateDailyDataWithZeros(sourceData, 50) };
}

function aggregateByDate(rows: DashboardRow[]): DateValue[] {
	const map = new Map<string, number>();
	for (const row of rows) {
		map.set(row.date, (map.get(row.date) ?? 0) + (row.convertedAmount ?? 0));
	}
	return Array.from(map.entries()).map(([date, value]) => ({ date, value }));
}

/** Row counts per date, summed downstream by the same bucketing as every other series. */
function aggregateCountByDate(rows: DashboardRow[]): DateValue[] {
	const map = new Map<string, number>();
	for (const row of rows) {
		map.set(row.date, (map.get(row.date) ?? 0) + 1);
	}
	return Array.from(map.entries()).map(([date, value]) => ({ date, value }));
}

/**
 * Per-date, per-category aggregation for the stacked-bar category mode.
 * Shape: [{ date, [categoryId]: amount, ... }]
 */
function aggregateByDateAndCategory(rows: DashboardRow[]): Record<string, number | string>[] {
	const byDate = new Map<string, Map<string, number>>();

	for (const row of rows) {
		const categoryId = row.category?.id ?? "uncategorized";
		let dateMap = byDate.get(row.date);
		if (!dateMap) {
			dateMap = new Map();
			byDate.set(row.date, dateMap);
		}
		dateMap.set(categoryId, (dateMap.get(categoryId) ?? 0) + (row.convertedAmount ?? 0));
	}

	return Array.from(byDate.entries()).map(([date, categoryMap]) => {
		const entry: Record<string, number | string> = { date };
		for (const [catId, amount] of categoryMap.entries()) {
			entry[catId] = amount;
		}
		return entry;
	});
}

// ---------------------------------------------------------------------------
// Period stats
// ---------------------------------------------------------------------------

interface PeriodStats {
	total: number;
	count: number;
	activeDays: number;
	previousTotal: number;
	previousCount: number;
	previousActiveDays: number;
	amountChange: PercentageChange;
	countChange: PercentageChange;
	activeDaysChange: PercentageChange;
	hasComparison: boolean;
	comparisonText: string | null;
}

function computePeriodStats(
	inRangeRows: DashboardRow[],
	allRows: DashboardRow[],
	selection: RangeSelection & { currency: string },
): PeriodStats {
	const { dateRange, customRange, currency } = selection;

	const comparisonRange = calculateComparisonDateRange(dateRange, customRange);
	const previousRows = comparisonRange
		? allRows.filter((row) => {
				const rowDate = datetime.parse(row.date, "yyyy-MM-dd", new Date());
				return rowDate >= comparisonRange.startDate && rowDate <= comparisonRange.endDate;
			})
		: [];

	const total = sumConvertedAmounts(inRangeRows);
	const previousTotal = sumConvertedAmounts(previousRows);
	const activeDays = new Set(inRangeRows.map((row) => row.date)).size;
	const previousActiveDays = new Set(previousRows.map((row) => row.date)).size;

	return {
		total,
		count: inRangeRows.length,
		activeDays,
		previousTotal,
		previousCount: previousRows.length,
		previousActiveDays,
		amountChange: calculatePercentageChange(total, previousTotal, currency),
		countChange: calculatePercentageChange(inRangeRows.length, previousRows.length, currency),
		activeDaysChange: calculatePercentageChange(activeDays, previousActiveDays, currency),
		hasComparison: comparisonRange !== null,
		comparisonText: getComparisonPeriodText(dateRange, customRange),
	};
}

// ---------------------------------------------------------------------------
// Cash flow
// ---------------------------------------------------------------------------

export interface CashFlowPoint {
	date: string;
	net: number;
	balance: number;
	/** transactions recorded in this bucket, both directions */
	count: number;
	isMonthly?: boolean;
}

/** Merged income/expense series with cumulative balance, on the shared bucketing. */
function cashFlowSeriesForRange(
	incomeData: DateValue[],
	expenseData: DateValue[],
	countData: DateValue[],
	selection: RangeSelection,
): { bucket: SeriesBucket; points: CashFlowPoint[] } {
	const { bucket, points: incomePoints } = seriesForRange(incomeData, selection);
	const { points: expensePoints } = seriesForRange(expenseData, selection);
	const countByBucket = new Map(
		seriesForRange(countData, selection).points.map((point) => [point.date, point.value]),
	);

	const merged = new Map<string, { net: number; isMonthly?: boolean }>();

	for (const item of incomePoints) {
		merged.set(item.date, { net: item.value, isMonthly: item.isMonthly });
	}
	for (const item of expensePoints) {
		const existing = merged.get(item.date);
		if (existing) {
			existing.net -= item.value;
			existing.isMonthly = item.isMonthly ?? existing.isMonthly;
		} else {
			merged.set(item.date, { net: -item.value, isMonthly: item.isMonthly });
		}
	}

	const sorted = Array.from(merged.entries())
		.map(([date, values]) => ({ date, net: values.net, isMonthly: values.isMonthly }))
		.sort((a, b) => a.date.localeCompare(b.date));

	let balance = 0;
	const points = sorted.map((item) => {
		balance += item.net;
		return {
			date: item.date,
			net: item.net,
			balance,
			count: countByBucket.get(item.date) ?? 0,
			isMonthly: item.isMonthly,
		};
	});

	return { bucket, points };
}

interface CashFlowSideStats {
	total: number;
	previousTotal: number;
	change: PercentageChange;
}

interface CashFlowStats {
	income: CashFlowSideStats;
	expenses: CashFlowSideStats;
	net: CashFlowSideStats;
	transactions: { count: number; previousCount: number; diff: number };
	hasComparison: boolean;
	comparisonText: string | null;
}

function computeCashFlowStats(
	inRangeIncomes: DashboardRow[],
	inRangeExpenses: DashboardRow[],
	allIncomes: DashboardRow[],
	allExpenses: DashboardRow[],
	selection: RangeSelection & { currency: string },
): CashFlowStats {
	const { dateRange, customRange, currency } = selection;

	const comparisonRange = calculateComparisonDateRange(dateRange, customRange);
	const inComparison = (row: DashboardRow) => {
		if (!comparisonRange) return false;
		const rowDate = datetime.parse(row.date, "yyyy-MM-dd", new Date());
		return rowDate >= comparisonRange.startDate && rowDate <= comparisonRange.endDate;
	};

	const previousIncomes = comparisonRange ? allIncomes.filter(inComparison) : [];
	const previousExpenses = comparisonRange ? allExpenses.filter(inComparison) : [];

	const incomeTotal = sumConvertedAmounts(inRangeIncomes);
	const expensesTotal = sumConvertedAmounts(inRangeExpenses);
	const previousIncomeTotal = sumConvertedAmounts(previousIncomes);
	const previousExpensesTotal = sumConvertedAmounts(previousExpenses);

	const net = incomeTotal - expensesTotal;
	const previousNet = previousIncomeTotal - previousExpensesTotal;
	const count = inRangeIncomes.length + inRangeExpenses.length;
	const previousCount = previousIncomes.length + previousExpenses.length;

	return {
		income: {
			total: incomeTotal,
			previousTotal: previousIncomeTotal,
			change: calculatePercentageChange(incomeTotal, previousIncomeTotal, currency),
		},
		expenses: {
			total: expensesTotal,
			previousTotal: previousExpensesTotal,
			change: calculatePercentageChange(expensesTotal, previousExpensesTotal, currency),
		},
		net: {
			total: net,
			previousTotal: previousNet,
			change: calculatePercentageChange(net, previousNet, currency),
		},
		transactions: { count, previousCount, diff: count - previousCount },
		hasComparison: comparisonRange !== null,
		comparisonText: getComparisonPeriodText(dateRange, customRange),
	};
}

// ---------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------

/** Minimal category shape the model derives from. SyncedCategory satisfies it. */
export interface CategoryLike {
	id: string;
	name: string;
	color: ColorSchema;
}

export interface CategoryBreakdownEntry {
	id: string;
	name: string;
	color: ColorSchema;
	value: number;
}

/** In-range expense totals per category, positive only, sorted desc. */
function aggregateByCategory(
	inRangeRows: DashboardRow[],
	categories: CategoryLike[],
): CategoryBreakdownEntry[] {
	const totals = new Map<string, number>();
	for (const row of inRangeRows) {
		const categoryId = row.category?.id;
		if (!categoryId) continue;
		totals.set(categoryId, (totals.get(categoryId) ?? 0) + (row.convertedAmount ?? 0));
	}

	const infoById = new Map(categories.map((c) => [c.id, c]));

	return Array.from(totals.entries())
		.map(([categoryId, total]) => {
			const category = infoById.get(categoryId);
			return {
				id: categoryId,
				name: category?.name || "Unknown",
				color: category?.color || ("gray" as ColorSchema),
				value: total,
			};
		})
		.filter((entry) => entry.value > 0)
		.sort((a, b) => b.value - a.value);
}

// ---------------------------------------------------------------------------
// The whole dashboard model
// ---------------------------------------------------------------------------

export interface DashboardModelInput<C extends CategoryLike = CategoryLike> {
	expenses: DashboardRow[];
	incomes: DashboardRow[];
	categories: C[];
	currency: string;
	dateRange: PredefinedDateRange;
	customRange: CustomDateRange | null;
	groupBy: ChartGroupBy;
}

export interface DashboardModel<C extends CategoryLike = CategoryLike> {
	currency: string;
	range: {
		selected: PredefinedDateRange;
		custom: CustomDateRange | null;
		groupBy: ChartGroupBy;
		bucket: SeriesBucket;
		comparison: { startDate: Date; endDate: Date } | null;
		comparisonText: string | null;
		hasComparison: boolean;
	};
	expenses: {
		inRange: DashboardRow[];
		series: SeriesPoint[];
		byDateAndCategory: Record<string, number | string>[];
		stats: PeriodStats;
	};
	incomes: {
		inRange: DashboardRow[];
		series: SeriesPoint[];
		stats: PeriodStats;
	};
	cashFlow: {
		series: CashFlowPoint[];
		stats: CashFlowStats;
	};
	categories: {
		list: C[];
		infoMap: Record<string, { name: string; color: string }>;
		breakdown: CategoryBreakdownEntry[];
	};
}

export function createDashboardModel<C extends CategoryLike>(
	input: DashboardModelInput<C>,
): DashboardModel<C> {
	const { expenses, incomes, categories, currency, dateRange, customRange, groupBy } = input;
	const selection: RangeSelection = { dateRange, customRange, groupBy };
	const statsSelection = { ...selection, currency };

	const inRangeExpenses = filterRowsByRange(expenses, dateRange, customRange);
	const inRangeIncomes = filterRowsByRange(incomes, dateRange, customRange);

	const expenseSeries = seriesForRange(aggregateByDate(inRangeExpenses), selection);
	const incomeSeries = seriesForRange(aggregateByDate(inRangeIncomes), selection);

	const cashFlowSeries = cashFlowSeriesForRange(
		aggregateByDate(inRangeIncomes),
		aggregateByDate(inRangeExpenses),
		aggregateCountByDate([...inRangeIncomes, ...inRangeExpenses]),
		selection,
	);

	const expenseStats = computePeriodStats(inRangeExpenses, expenses, statsSelection);
	const incomeStats = computePeriodStats(inRangeIncomes, incomes, statsSelection);
	const cashFlowStats = computeCashFlowStats(
		inRangeIncomes,
		inRangeExpenses,
		incomes,
		expenses,
		statsSelection,
	);

	const categoryInfoMap: Record<string, { name: string; color: string }> = {};
	for (const category of categories) {
		categoryInfoMap[category.id] = { name: category.name, color: category.color };
	}
	categoryInfoMap.uncategorized = { name: "Uncategorized", color: "gray" };

	const comparisonRange = calculateComparisonDateRange(dateRange, customRange);

	return {
		currency,
		range: {
			selected: dateRange,
			custom: customRange,
			groupBy,
			bucket: expenseSeries.bucket,
			comparison: comparisonRange,
			comparisonText: expenseStats.comparisonText,
			hasComparison: comparisonRange !== null,
		},
		expenses: {
			inRange: inRangeExpenses,
			series: expenseSeries.points,
			byDateAndCategory: aggregateByDateAndCategory(inRangeExpenses),
			stats: expenseStats,
		},
		incomes: {
			inRange: inRangeIncomes,
			series: incomeSeries.points,
			stats: incomeStats,
		},
		cashFlow: {
			series: cashFlowSeries.points,
			stats: cashFlowStats,
		},
		categories: {
			list: categories,
			infoMap: categoryInfoMap,
			breakdown: aggregateByCategory(inRangeExpenses, categories),
		},
	};
}
