import { Badge } from "@hoalu/ui/badge";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@hoalu/ui/empty";
import { cn } from "@hoalu/ui/utils";
import { useValue } from "@legendapp/state/react";
import { useNavigate, useParams } from "@tanstack/react-router";
import { type ColumnDef } from "@tanstack/react-table";
import { memo, useCallback, type MutableRefObject, type ReactNode } from "react";

import { type CategoryTypeFilter, categorySearchKeywords$ } from "#app/atoms/categories.ts";
import {
	type SyncedCategory,
	useFilteredCategories,
} from "#app/components/categories/use-categories.ts";
import { GroupedVirtualTable } from "#app/components/virtual-table/grouped-virtual-table.tsx";
import { MobileListRow } from "#app/components/virtual-table/mobile-list-row.tsx";
import { createCategoryTheme, createChartColor } from "#app/helpers/colors.ts";
import { CATEGORY_TYPE_LABELS } from "#app/helpers/constants.ts";

import type { HeaderOnlyTableFeatures } from "#app/lib/table-features.ts";

const GRID_TEMPLATE = "grid grid-cols-[var(--category-size)_1fr]";

const columns: ColumnDef<HeaderOnlyTableFeatures, SyncedCategory>[] = [
	{ id: "category", header: "Category" },
	{ id: "description", header: "Description" },
];

function CategoryBadge({ name, color }: Pick<SyncedCategory, "name" | "color">) {
	return (
		<Badge className={cn(createCategoryTheme(color), "max-w-full")} title={name}>
			<span className="min-w-0 truncate">{name}</span>
		</Badge>
	);
}

function CategoryContent(props: SyncedCategory) {
	return (
		<>
			<div className="flex min-w-0 items-center px-4 py-3">
				<CategoryBadge name={props.name} color={props.color} />
			</div>
			<div className="flex min-w-0 items-center px-4 py-3">
				{props.description ? (
					<p className="text-muted-foreground truncate text-xs" title={props.description}>
						{props.description}
					</p>
				) : (
					<span className="text-muted-foreground text-sm">—</span>
				)}
			</div>
		</>
	);
}

function CategoryGroupHeader({ type, total }: { type: SyncedCategory["type"]; total: number }) {
	return (
		<div
			data-slot="category-group-header"
			className="bg-muted flex w-full items-center gap-2 border-b px-4 py-1 text-xs"
		>
			<span className="font-medium">{CATEGORY_TYPE_LABELS[type]}</span>
			<Badge size="sm" variant="secondary">
				{total}
			</Badge>
		</div>
	);
}

const emptyStates: Record<CategoryTypeFilter, ReactNode> = {
	all: (
		<Empty>
			<EmptyHeader>
				<EmptyTitle>No categories</EmptyTitle>
				<EmptyDescription>
					Create your first category to start labeling transactions.
				</EmptyDescription>
			</EmptyHeader>
		</Empty>
	),
	expense: (
		<Empty>
			<EmptyHeader>
				<EmptyTitle>No expense categories</EmptyTitle>
				<EmptyDescription>Expense categories will appear here.</EmptyDescription>
			</EmptyHeader>
		</Empty>
	),
	income: (
		<Empty>
			<EmptyHeader>
				<EmptyTitle>No income categories</EmptyTitle>
				<EmptyDescription>Income categories will appear here.</EmptyDescription>
			</EmptyHeader>
		</Empty>
	),
};

function CategoryList({
	typeFilter,
	scrollRef,
}: {
	typeFilter: CategoryTypeFilter;
	scrollRef?: MutableRefObject<number>;
}) {
	const categories = useFilteredCategories();
	const searchKeywords = useValue(categorySearchKeywords$).trim();
	const navigate = useNavigate();
	const { slug } = useParams({ from: "/_dashboard/$slug" });

	const handleSelect = useCallback(
		(id: string | null) => {
			if (!id) {
				navigate({ to: "/$slug/categories", params: { slug } });
				return;
			}
			navigate({
				to: "/$slug/categories/$categoryId",
				params: { slug, categoryId: id },
				resetScroll: false,
			});
		},
		[navigate, slug],
	);

	const renderGroupHeader = useCallback((groupKey: string, items: SyncedCategory[]) => {
		return <CategoryGroupHeader type={groupKey as SyncedCategory["type"]} total={items.length} />;
	}, []);

	const renderRow = useCallback(
		(item: SyncedCategory, _isSelected: boolean) => <CategoryContent {...item} />,
		[],
	);

	const renderCardRow = useCallback(
		(item: SyncedCategory, _isSelected: boolean) => (
			<MobileListRow
				primary={
					<span className="flex min-w-0 items-center gap-1.5">
						<span
							className={cn("size-2 shrink-0 rounded-full", createChartColor(item.color))}
							aria-hidden="true"
						/>
						<span className="truncate">{item.name}</span>
					</span>
				}
				meta={item.description || "—"}
			/>
		),
		[],
	);

	return (
		<GroupedVirtualTable<SyncedCategory, SyncedCategory["type"]>
			items={categories}
			getItemId={(category) => category.id}
			groupBy={typeFilter === "all" ? (category) => category.type : undefined}
			groupOrder={["expense", "income"]}
			renderGroupHeader={renderGroupHeader}
			columns={columns}
			gridTemplate={GRID_TEMPLATE}
			estimateRowSize={45}
			renderCardRow={renderCardRow}
			onSelectItem={handleSelect}
			enableKeyboardNav={false}
			scrollPositionRef={scrollRef}
			emptyState={
				searchKeywords ? (
					<Empty>
						<EmptyHeader>
							<EmptyTitle>No matching categories</EmptyTitle>
							<EmptyDescription>
								Nothing matches “{searchKeywords}”. Try another name or clear the search.
							</EmptyDescription>
						</EmptyHeader>
					</Empty>
				) : (
					emptyStates[typeFilter]
				)
			}
			label="Categories"
			renderRow={renderRow}
		/>
	);
}

export default memo(CategoryList);
