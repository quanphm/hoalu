import { useValue } from "@legendapp/state/react";
import { useDeferredValue, useMemo } from "react";

import { categorySearchKeywords$, categoryTypeFilter$ } from "#app/atoms/categories.ts";
import { useFuzzyFilter } from "#app/hooks/use-fuzzy-search.ts";
import { useCategories } from "#app/lib/read-model/index.ts";

export function useLiveQueryCategories() {
	return useCategories();
}

type SyncedCategories = ReturnType<typeof useLiveQueryCategories>;
export type SyncedCategory = SyncedCategories[number];

const getCategoryTextFields = (category: SyncedCategory) => [category.name, category.description];

/**
 * Categories as shown by the categories page: type filter, then name order,
 * then fuzzy search. Both the list and the detail page read this so keyboard
 * navigation walks the same order the user sees.
 */
export function useFilteredCategories(): SyncedCategory[] {
	const categories = useLiveQueryCategories();
	const typeFilter = useValue(categoryTypeFilter$);
	const searchKeywords = useValue(categorySearchKeywords$);
	const deferredSearchKeywords = useDeferredValue(searchKeywords);

	const filtered = useMemo(
		() =>
			[...categories]
				.filter((category) => typeFilter === "all" || category.type === typeFilter)
				.sort((a, b) => a.name.localeCompare(b.name)),
		[categories, typeFilter],
	);

	return useFuzzyFilter(filtered, deferredSearchKeywords, {
		getTextFields: getCategoryTextFields,
	});
}
