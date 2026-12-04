import { toastManager } from "@hoalu/ui/toast";
import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

import { WorkspaceActionProvider } from "#app/components/providers/workspace-action-provider.tsx";
import { openWorkspace } from "#app/lib/workspace-bootstrap.ts";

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
	return (
		<WorkspaceActionProvider>
			<Outlet />
		</WorkspaceActionProvider>
	);
}
