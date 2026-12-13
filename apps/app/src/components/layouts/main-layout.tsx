import { GithubLogoIcon, XLogoIcon } from "@hoalu/icons/phosphor";
import {
	Sidebar,
	SidebarContent,
	SidebarFooter,
	SidebarHeader,
	SidebarInset,
	SidebarMenu,
	SidebarMenuItem,
	SidebarProvider,
} from "@hoalu/ui/sidebar";
import { Button } from "@hoalu/walter/button";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useParams } from "@tanstack/react-router";

import { AppLogo } from "#app/components/layouts/app-logo.tsx";
import { NavUser } from "#app/components/layouts/nav-user.tsx";
import { NavWorkspace } from "#app/components/layouts/nav-workspace.tsx";
import { WorkspaceSwitcher } from "#app/components/layouts/workspace-switcher.tsx";
import { listWorkspacesOptions } from "#app/services/query-options.ts";

import { NavWorkspaceList } from "./nav-workspace-list";

export function MainLayout({ children }: { children: React.ReactNode }) {
	const params = useParams({ strict: false });
	const hasSlug = !!params.slug;

	const { data: workspaces } = useSuspenseQuery(listWorkspacesOptions());
	const currentWorkspace = workspaces.find((ws) => ws.slug === params.slug);

	return (
		<SidebarProvider>
			<Sidebar>
				<SidebarHeader>
					<SidebarMenu>
						<SidebarMenuItem>
							{hasSlug && currentWorkspace ? (
								<WorkspaceSwitcher selectedWorkspace={currentWorkspace} />
							) : null}
						</SidebarMenuItem>
					</SidebarMenu>
				</SidebarHeader>
				<SidebarContent className="gap-0">
					{hasSlug && <NavWorkspace />}
					{!hasSlug && <NavWorkspaceList />}
				</SidebarContent>
				<SidebarFooter className="gap-0 p-0">
					<div className="flex items-center gap-2.5 border-t p-0">
						<NavUser />
					</div>
					<div className="flex items-center gap-2.5 border-t px-4 py-2">
						<p className="text-muted-foreground font-mono text-xs leading-none tracking-tight">
							{import.meta.env.PUBLIC_APP_VERSION}
						</p>
						<Button
							variant="link"
							size="icon-sm"
							aria-label="Hoalu on GitHub"
							className="size-6 [&_svg:not([class*='size-'])]:size-3"
							render={
								<a href="https://github.com/quanphm/hoalu" target="_blank" rel="noreferrer">
									<GithubLogoIcon />
								</a>
							}
						/>
						<Button
							variant="link"
							size="icon-sm"
							aria-label="Hoalu on X"
							className="size-6 [&_svg:not([class*='size-'])]:size-3"
							render={
								<a href="https://x.com/quanphmm" target="_blank" rel="noreferrer">
									<XLogoIcon />
								</a>
							}
						/>
					</div>
				</SidebarFooter>
			</Sidebar>
			<SidebarInset className="overflow-auto">{children}</SidebarInset>
		</SidebarProvider>
	);
}
