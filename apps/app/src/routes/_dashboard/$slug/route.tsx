import { toastManager } from "@hoalu/ui/toast";
import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

import { WorkspaceActionProvider } from "#app/components/providers/workspace-action-provider.tsx";
import { openWorkspace, type WorkspaceBootstrap } from "#app/lib/workspace-bootstrap.ts";

export const Route = createFileRoute("/_dashboard/$slug")({
	loader: async ({ params: { slug } }) => {
		const bootstrap = await openWorkspace(slug);

		if (bootstrap.status === "unusable") {
			console.error("[workspace] cannot open this workspace:", bootstrap.reason, bootstrap.error);
			toastManager.add({
				title: "Could not open this workspace.",
				description:
					bootstrap.reason === "unknown-workspace"
						? "It does not exist, or you are not a member."
						: "There is no connection and no saved copy on this device.",
				type: "error",
			});
			throw redirect({ to: "/" });
		}

		return bootstrap;
	},
	onError: (error) => {
		console.error("[workspace route] loader failed", error);
		toastManager.add({
			title: "Something went wrong.",
			description: error.message,
			type: "error",
		});
	},
	component: RouteComponent,
});

function RouteComponent() {
	const bootstrap = Route.useLoaderData();

	return (
		<WorkspaceActionProvider>
			<WorkspaceStatus bootstrap={bootstrap} />
			<Outlet />
		</WorkspaceActionProvider>
	);
}

function WorkspaceStatus({ bootstrap }: { bootstrap: WorkspaceBootstrap }) {
	if (bootstrap.status === "unusable") return null;

	const notices = [
		bootstrap.collections === "unavailable"
			? "This workspace's saved data could not be loaded."
			: null,
		bootstrap.collections === "restored"
			? "Showing the copy saved on this device. Sync is unavailable."
			: null,
		bootstrap.persistence === "unavailable"
			? "This browser is not keeping a local copy, so a reload needs a connection."
			: null,
		bootstrap.writes === "volatile" ? "Changes made now will not be saved for later." : null,
	].filter((notice) => notice !== null);

	if (notices.length === 0) return null;

	return (
		<output className="bg-muted text-muted-foreground block w-full border-b px-4 py-2 text-xs">
			{notices.join(" ")}
		</output>
	);
}
