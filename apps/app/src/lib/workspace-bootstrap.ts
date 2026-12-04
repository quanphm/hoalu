import { preloadExpenseView } from "#app/components/expenses/use-expenses.ts";
import { preloadBillsView } from "#app/components/recurring-bills/use-recurring-bills.ts";
import { preloadWalletView } from "#app/components/wallets/use-wallets.ts";
import {
	categoryCollectionFactory,
	exchangeRateCollectionFactory,
	expenseCollectionFactory,
	walletCollectionFactory,
} from "#app/lib/collections/index.ts";
import {
	hasPersistence,
	initPersistence,
	INITIAL_RENDER,
} from "#app/lib/collections/persistence.ts";
import { getOfflineExecutor } from "#app/lib/offline/executor.ts";
import { queryClient } from "#app/lib/query-client.ts";
import { getWorkspaceDetailsOptions, listWorkspacesOptions } from "#app/services/query-options.ts";

export type WorkspaceShell = "fresh" | "restored";
export type WorkspaceCollections = "fresh" | "restored" | "unavailable";
export type WorkspaceWrites = "durable" | "volatile";
export type WorkspacePersistence = "available" | "unavailable";

export interface WorkspaceReady {
	status: "ready";
	shell: WorkspaceShell;
	collections: WorkspaceCollections;
	writes: WorkspaceWrites;
	persistence: WorkspacePersistence;
}

export interface WorkspaceUnusable {
	status: "unusable";
	reason: "unknown-workspace" | "unreachable";
	error?: unknown;
}

export type WorkspaceBootstrap = WorkspaceReady | WorkspaceUnusable;

interface ShellReady {
	status: "ready";
	shell: WorkspaceShell;
}

function isKnownWorkspace(slug: string): boolean {
	const workspaces = queryClient.getQueryData(listWorkspacesOptions().queryKey);
	return !workspaces || workspaces.some((workspace) => workspace.slug === slug);
}

async function resolveShell(slug: string): Promise<ShellReady | WorkspaceUnusable> {
	const options = getWorkspaceDetailsOptions(slug);
	const saved = queryClient.getQueryData(options.queryKey);

	if (saved) {
		if (navigator.onLine) {
			await queryClient.ensureQueryData(options).catch((error: unknown) => {
				console.warn(
					"[workspace] could not refresh the workspace details, rendering the saved copy:",
					error,
				);
			});
		}
		return { status: "ready", shell: "restored" };
	}

	if (!navigator.onLine) {
		return { status: "unusable", reason: "unreachable" };
	}

	try {
		await queryClient.ensureQueryData(options);
		return { status: "ready", shell: "fresh" };
	} catch (error) {
		return {
			status: "unusable",
			reason: isKnownWorkspace(slug) ? "unreachable" : "unknown-workspace",
			error,
		};
	}
}

function workspaceCollections(slug: string) {
	return [
		expenseCollectionFactory(slug),
		categoryCollectionFactory(slug),
		walletCollectionFactory(slug),
		exchangeRateCollectionFactory(),
	];
}

function hasRows(collections: ReturnType<typeof workspaceCollections>): boolean {
	return collections.some((collection) => collection.size > 0);
}

function afterDeadline(ms: number): Promise<null> {
	return new Promise((resolve) => {
		setTimeout(() => resolve(null), ms);
	});
}

async function resolveCollections(slug: string): Promise<WorkspaceCollections> {
	const collections = workspaceCollections(slug);
	const online = navigator.onLine;
	const preloads = Promise.allSettled(collections.map((collection) => collection.preload()));

	const settled = online
		? await preloads
		: await Promise.race([preloads, afterDeadline(INITIAL_RENDER.networkTimeoutMs + 1_000)]);

	const degraded =
		settled === null ||
		settled.some((result) => result.status === "rejected") ||
		collections.some((collection) => collection.health.hasErrors);
	if (online && !degraded) return "fresh";

	return hasRows(collections) ? "restored" : "unavailable";
}

async function resolveWrites(slug: string): Promise<WorkspaceWrites> {
	const executor = getOfflineExecutor(slug);

	try {
		await executor.waitForInit();
	} catch (error) {
		console.warn("[workspace] the offline outbox did not start, writes will not be queued:", error);
		return "volatile";
	}

	return executor.storageDiagnostic.mode === "offline" ? "durable" : "volatile";
}

export async function openWorkspace(slug: string): Promise<WorkspaceBootstrap> {
	await initPersistence();

	const shellPromise = resolveShell(slug);
	const collectionsPromise = resolveCollections(slug);

	const shell = await shellPromise;
	if (shell.status === "unusable") {
		void collectionsPromise.catch(() => undefined);
		return shell;
	}

	const collections = await collectionsPromise;

	preloadExpenseView(slug);
	preloadWalletView(slug);
	preloadBillsView(slug);

	const writes = await resolveWrites(slug);

	return {
		status: "ready",
		shell: shell.shell,
		collections,
		writes,
		persistence: hasPersistence() ? "available" : "unavailable",
	};
}
