type CollectionWithCleanup = {
	cleanup: (options?: { dependents?: boolean }) => Promise<void> | void;
};

export function createCollectionFactory<T extends CollectionWithCleanup>(
	createFn: (slug: string) => T,
) {
	const instances = new Map<string, T>();

	return {
		get(slug: string): T {
			const existing = instances.get(slug);
			if (existing) {
				return existing;
			}

			const collection = createFn(slug);
			instances.set(slug, collection);
			return collection;
		},

		async clear(slug?: string) {
			if (slug) {
				const collection = instances.get(slug);
				if (collection) {
					instances.delete(slug);
					await collection.cleanup({ dependents: true });
				}
			} else {
				const collections = Array.from(instances.values());
				instances.clear();
				await Promise.all(
					collections.map(async (collection) => {
						await collection.cleanup({ dependents: true });
					}),
				);
			}
		},
	};
}
