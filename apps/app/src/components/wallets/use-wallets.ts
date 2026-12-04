import { count, createLiveQueryCollection, eq, useLiveQuery } from "@tanstack/react-db";
import { useMemo } from "react";

import { useWorkspace } from "#app/hooks/use-workspace.ts";
import { createDerivedViewCache } from "#app/lib/collections/derived-view-cache.ts";
import { expenseCollectionFactory, walletCollectionFactory } from "#app/lib/collections/index.ts";

import type { WalletSchema } from "#app/lib/schema.ts";
import type { WalletTypeSchema } from "@hoalu/schema/schema";

function buildWalletView(slug: string) {
	const walletCollection = walletCollectionFactory(slug);
	const expenseCollection = expenseCollectionFactory(slug);

	return createLiveQueryCollection({
		startSync: true,
		query: (q) =>
			q
				.from({ wallet: walletCollection })
				.leftJoin({ expense: expenseCollection }, ({ wallet, expense }) =>
					eq(wallet.id, expense.wallet_id),
				)
				.groupBy(({ wallet }) => [
					wallet.id,
					wallet.name,
					wallet.description,
					wallet.currency,
					wallet.type,
					wallet.is_active,
					wallet.owner_id,
					wallet.created_at,
				])
				.select(({ wallet }) => ({
					id: wallet.id,
					name: wallet.name,
					description: wallet.description,
					currency: wallet.currency,
					type: wallet.type,
					isActive: wallet.is_active,
					ownerId: wallet.owner_id,
					createdAt: wallet.created_at,
					total: count(wallet.id),
				})),
	});
}

const walletViews = createDerivedViewCache(buildWalletView);

function getWalletView(slug: string) {
	return walletViews.get(slug);
}

export function preloadWalletView(slug: string) {
	void getWalletView(slug).preload();
}

export function clearWalletView(slug?: string) {
	if (slug) {
		walletViews.delete(slug);
		return;
	}
	walletViews.clear();
}

export function useLiveQueryWallets(): WalletSchema[] {
	const workspace = useWorkspace();
	const view = getWalletView(workspace.slug);

	const memberMap = useMemo(() => {
		const map = new Map<string, WalletSchema["owner"]>();
		for (const member of workspace.members) {
			map.set(member.userId, {
				id: member.user.id,
				publicId: member.user.publicId,
				name: member.user.name,
				email: member.user.email,
				image: member.user.image ?? null,
			});
		}
		return map;
	}, [workspace.members]);

	const { data } = useLiveQuery(view);

	return useMemo(() => {
		if (!data) return [];
		return data
			.map((wallet) => ({
				id: wallet.id,
				name: wallet.name,
				description: wallet.description,
				currency: wallet.currency,
				type: wallet.type,
				isActive: wallet.isActive,
				createdAt: wallet.createdAt,
				owner: memberMap.get(wallet.ownerId) ?? {
					id: wallet.ownerId,
					publicId: "",
					name: "Unknown",
					email: "",
					image: null,
				},
				total: wallet.total,
			}))
			.sort((a, b) => b.total - a.total);
	}, [data, memberMap]);
}

type SyncedWallets = ReturnType<typeof useLiveQueryWallets>;
export type SyncedWallet = SyncedWallets[number];

export interface WalletGroupOption {
	label: string;
	value: string;
	currency: string;
	type: WalletTypeSchema;
}
export type WalletGroups = Record<string, { name: string; options: WalletGroupOption[] }>;

export function buildWalletGroups(
	wallets: SyncedWallet[],
	options?: { activeOnly?: boolean },
): WalletGroups {
	return wallets.reduce<WalletGroups>((result, current) => {
		if (options?.activeOnly && !current.isActive) {
			return result;
		}
		const owner = current.owner;
		if (!result[owner.id]) {
			result[owner.id] = {
				name: owner.name,
				options: [
					{
						label: current.name,
						value: current.id,
						currency: current.currency,
						type: current.type,
					},
				],
			};
		} else {
			result[owner.id].options.push({
				label: current.name,
				value: current.id,
				currency: current.currency,
				type: current.type,
			});
		}
		return result;
	}, {});
}
