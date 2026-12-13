import { WifiSlashIcon } from "@hoalu/icons/phosphor";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@hoalu/ui/empty";
import { Button } from "@hoalu/walter/button";
import { useInfiniteQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { FileLibrary, FileSearch } from "#app/components/files/file-library.tsx";
import { PageContent } from "#app/components/layouts/page-content.tsx";
import { Toolbar, ToolbarGroup, ToolbarTitle } from "#app/components/layouts/toolbar.tsx";
import { useOnlineStatus } from "#app/hooks/use-online-status.ts";
import { filesQueryOptions } from "#app/services/query-options.ts";

export const Route = createFileRoute("/_dashboard/$slug/files")({
	loader: async ({ context: { queryClient }, params: { slug } }) => {
		await queryClient.prefetchInfiniteQuery(filesQueryOptions(slug)).catch((error: unknown) => {
			console.warn("[files] the library could not be prefetched, the page will retry:", error);
		});
	},
	component: RouteComponent,
});

function RouteComponent() {
	const { slug } = Route.useParams();
	const online = useOnlineStatus();
	const filesQuery = useInfiniteQuery(filesQueryOptions(slug));
	const [query, setQuery] = useState("");

	const { data, hasNextPage, isFetchingNextPage, fetchNextPage, refetch } = filesQuery;
	const files = data?.pages.flatMap((page) => page.data) ?? [];
	const imageTotal = data?.pages[0]?.totals.images ?? 0;
	const isSearching = query.trim().length > 0;

	useEffect(() => {
		if (!isSearching || !hasNextPage || isFetchingNextPage) return;
		void fetchNextPage();
	}, [isSearching, hasNextPage, isFetchingNextPage, fetchNextPage]);

	return (
		<>
			<Toolbar>
				<ToolbarGroup>
					<ToolbarTitle>Files</ToolbarTitle>
				</ToolbarGroup>
			</Toolbar>

			<PageContent>
				{files.length > 0 && (
					<div className="bg-card sticky top-0 z-20 flex w-full min-w-0 items-center gap-2 border-b px-4 py-2">
						<FileSearch value={query} onValueChange={setQuery} />
					</div>
				)}

				{!online && files.length > 0 && (
					<output className="bg-muted text-muted-foreground block w-full border-b px-4 py-2 text-xs">
						Files need a connection. Showing what was already loaded.
					</output>
				)}

				<div className="p-4">
					{files.length === 0 ? (
						<FilesUnavailable
							online={online}
							failed={filesQuery.isError}
							onRetry={() => void refetch()}
						/>
					) : (
						<FileLibrary
							files={files}
							imageTotal={imageTotal}
							query={query}
							hasNextPage={hasNextPage}
							isFetchingNextPage={isFetchingNextPage}
							onLoadMore={fetchNextPage}
						/>
					)}
				</div>
			</PageContent>
		</>
	);
}

function FilesUnavailable(props: { online: boolean; failed: boolean; onRetry: () => void }) {
	if (!props.online) {
		return (
			<Empty>
				<EmptyMedia variant="icon">
					<WifiSlashIcon />
				</EmptyMedia>
				<EmptyHeader>
					<EmptyTitle>Files need a connection</EmptyTitle>
					<EmptyDescription>
						Your files live on the server, not on this device. Reconnect to browse them.
					</EmptyDescription>
				</EmptyHeader>
			</Empty>
		);
	}

	if (!props.failed) {
		return (
			<Empty>
				<EmptyHeader>
					<EmptyTitle>Loading files</EmptyTitle>
				</EmptyHeader>
			</Empty>
		);
	}

	return (
		<Empty>
			<EmptyHeader>
				<EmptyTitle>Files did not load</EmptyTitle>
				<EmptyDescription>The file library could not be reached.</EmptyDescription>
			</EmptyHeader>
			<Button size="sm" variant="outline" onClick={props.onRetry}>
				Try again
			</Button>
		</Empty>
	);
}
