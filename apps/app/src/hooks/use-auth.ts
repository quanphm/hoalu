import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useRouter } from "@tanstack/react-router";

import {
	draftExpense$,
	draftIncome$,
	makeDraftExpense,
	makeDraftIncome,
} from "#app/atoms/index.ts";
import { authClient } from "#app/lib/auth-client.ts";
import { clearAllWorkspaceCollections } from "#app/lib/collections/index.ts";
import { disposeAllOfflineExecutors } from "#app/lib/offline/executor.ts";
import { authKeys, workspaceKeys } from "#app/lib/query-key-factory.ts";
import { clearReadModelViews } from "#app/lib/read-model/index.ts";
import { sessionOptions } from "#app/services/query-options.ts";

export function useAuth() {
	const router = useRouter();
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const { data, ...rest } = useQuery(sessionOptions());

	const signOut = async () => {
		authClient.signOut({
			fetchOptions: {
				onSuccess: async () => {
					queryClient.removeQueries({ queryKey: workspaceKeys.all });
					queryClient.removeQueries({ queryKey: authKeys.session });

					await disposeAllOfflineExecutors();
					await clearAllWorkspaceCollections();
					clearReadModelViews();

					router.invalidate().finally(() => {
						draftExpense$.set(makeDraftExpense());
						draftIncome$.set(makeDraftIncome());

						navigate({
							to: "/login",
							search: {
								redirect: location.href,
							},
						});
					});
				},
			},
		});
	};

	return {
		...rest,
		signOut,
		user: data?.user,
		session: data?.session,
	};
}
