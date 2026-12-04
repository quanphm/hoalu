import type { PendingMutation } from "@tanstack/db";

import { readApiResponse } from "#app/lib/offline/errors.ts";

export type EntityRow = Record<string, unknown>;

export type MutationTransaction = { transaction: { mutations: Array<PendingMutation> } };

export type AwaitTx = (txid: number) => Promise<unknown>;

export type WorkspaceQuery = { workspaceIdOrSlug: string };

export interface EntityContext {
	query: WorkspaceQuery;
	awaitTx: AwaitTx;
}

export interface EntityRoute {
	post: (input: { query: WorkspaceQuery; json: never }) => Promise<Response>;
	item: {
		$patch: (input: {
			query: WorkspaceQuery;
			param: { id: string };
			json: never;
		}) => Promise<Response>;
		$delete: (input: { query: WorkspaceQuery; param: { id: string } }) => Promise<Response>;
	};
}

interface EntityDescriptor<
	TRow extends EntityRow,
	TCollection extends { id: string },
	TMutationFn extends string,
> {
	mutationFn: TMutationFn;
	collection: (slug: string) => TCollection;
	fields: Partial<Record<keyof TRow & string, string>>;
	body: (row: TRow) => EntityRow;
	route: EntityRoute;
}

export function asText(value: unknown): string {
	return typeof value === "string" ? value : "";
}

export function asOptionalText(value: unknown): string | undefined {
	return typeof value === "string" && value.length > 0 ? value : undefined;
}

export function asNumber(value: unknown): number {
	const parsed = Number(value);
	return Number.isFinite(parsed) ? parsed : 0;
}

function changedFields(
	mutation: PendingMutation,
	mapping: Partial<Record<string, string>>,
): EntityRow {
	const changes = mutation.changes;
	const payload: EntityRow = {};
	for (const [column, field] of Object.entries(mapping)) {
		if (field && column in changes) payload[field] = changes[column] ?? null;
	}
	return payload;
}

async function persist(response: () => Promise<Response>, awaitTx: AwaitTx) {
	const result = await readApiResponse<{ txid?: number }>(await response());
	if (typeof result?.txid === "number") {
		await awaitTx(result.txid);
	}
}

/**
 * Hono RPC's request body is the exact generated union member; a collection
 * row is projected at runtime and validated by the API, so no static body
 * satisfies it.
 */
function asRequestBody(payload: EntityRow): never {
	// oxlint-disable-next-line typescript/no-unsafe-type-assertion
	return payload as never;
}

export function defineEntity<
	TRow extends EntityRow,
	TCollection extends { id: string },
	TMutationFn extends string,
>(descriptor: EntityDescriptor<TRow, TCollection, TMutationFn>) {
	const { mutationFn, collection, fields, body, route } = descriptor;

	const post = async (row: TRow, context: EntityContext) => {
		await persist(
			() => route.post({ query: context.query, json: asRequestBody(body(row)) }),
			context.awaitTx,
		);
	};

	const patch = async (id: string, payload: EntityRow, context: EntityContext) => {
		await persist(
			() =>
				route.item.$patch({
					query: context.query,
					param: { id },
					json: asRequestBody(payload),
				}),
			context.awaitTx,
		);
	};

	const remove = async (id: string, context: EntityContext) => {
		await persist(
			() => route.item.$delete({ query: context.query, param: { id } }),
			context.awaitTx,
		);
	};

	const run = async ({ transaction }: MutationTransaction, context: EntityContext) => {
		for (const mutation of transaction.mutations) {
			const row = mutation.modified;
			if (mutation.type === "insert") {
				// `modified` is the row the collection accepted; the schema already validated its shape.
				// oxlint-disable-next-line typescript/no-unsafe-type-assertion
				await post(row as TRow, context);
				continue;
			}
			if (mutation.type === "update") {
				await patch(asText(row.id), changedFields(mutation, fields), context);
				continue;
			}
			await remove(asText("id" in mutation.original ? mutation.original.id : undefined), context);
		}
	};

	return { mutationFn, collection, body, post, patch, remove, run };
}
