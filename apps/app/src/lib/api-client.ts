import { hc } from "hono/client";

import type { FileMetaSchema } from "#app/lib/schema.ts";
import type { ApiRoutes } from "@hoalu/api/types";

export const honoClient = hc<ApiRoutes>(`${import.meta.env.PUBLIC_API_URL}`, {
	init: {
		credentials: "include",
	},
});

const expenses = {
	parseQuickEntry: async (slug: string, text: string) => {
		const response = await honoClient.bff.expenses["parse-quick-entry"].$post({
			query: { workspaceIdOrSlug: slug },
			json: { text },
		});
		if (!response.ok) {
			const { message } = await response.json();
			throw new Error(message);
		}
		const { data } = await response.json();
		return data;
	},
};

const files = {
	createPresignedUploadUrl: async (slug: string, payload: FileMetaSchema) => {
		const response = await honoClient.bff.files["generate-upload-url"].$post({
			query: { workspaceIdOrSlug: slug },
			json: payload,
		});
		if (!response.ok) {
			const { message } = await response.json();
			throw new Error(message);
		}
		const { data } = await response.json();
		return data;
	},
	uploadWithPresignedUrl: async (
		slug: string,
		file: File,
		meta?: Omit<FileMetaSchema, "name" | "size" | "type">,
	) => {
		const presignedData = await files.createPresignedUploadUrl(slug, {
			size: file.size,
			type: file.type,
			...meta,
		});
		await fetch(presignedData.uploadUrl, {
			method: "PUT",
			headers: {
				"Content-Type": file.type,
			},
			body: file,
		});
		return {
			id: presignedData.id,
			name: presignedData.name,
			path: presignedData.s3Url,
		};
	},
	createImageExpense: async (slug: string, id: string, payload: { ids: string[] }) => {
		const response = await honoClient.bff.files.workspace.expense[":id"].$post({
			param: { id },
			query: { workspaceIdOrSlug: slug },
			json: { ids: payload.ids },
		});
		if (response.status !== 201) {
			throw new Error("Upload failed");
		}
		return true;
	},
	getWorkspaceLogo: async (slug: string) => {
		const response = await honoClient.bff.files.workspace.logo.$get({
			query: { workspaceIdOrSlug: slug },
		});
		if (!response.ok) {
			const { message } = await response.json();
			throw new Error(message);
		}
		const { data } = await response.json();
		return data;
	},
	getFiles: async (slug: string, params?: { limit?: number; cursor?: string }) => {
		const response = await honoClient.bff.files.workspace.$get({
			query: {
				workspaceIdOrSlug: slug,
				...(params?.limit ? { limit: String(params.limit) } : {}),
				...(params?.cursor ? { cursor: params.cursor } : {}),
			},
		});
		if (!response.ok) {
			const { message } = await response.json();
			throw new Error(message);
		}
		return response.json();
	},
	scanReceipt: async (slug: string, imagesBase64: string[]) => {
		const response = await honoClient.bff.files["scan-receipt"].$post({
			query: { workspaceIdOrSlug: slug },
			json: { imagesBase64 },
		});
		if (!response.ok) {
			const { message } = await response.json();
			throw new Error(message);
		}
		const { data } = await response.json();
		return data;
	},
	refineReceipt: async (
		slug: string,
		imageBase64: string,
		feedback: string,
		conversationHistory?: Array<{ role: "user" | "assistant"; content: string }>,
	) => {
		const response = await honoClient.bff.files["scan-receipt"].refine.$post({
			query: { workspaceIdOrSlug: slug },
			json: { imageBase64, feedback, conversationHistory },
		});
		if (!response.ok) {
			const { message } = await response.json();
			throw new Error(message);
		}
		const { data } = await response.json();
		return data;
	},
	getExpenseFiles: async (slug: string, expenseId: string) => {
		const response = await honoClient.bff.files.workspace.expense[":id"].$get({
			param: { id: expenseId },
			query: { workspaceIdOrSlug: slug },
		});
		if (!response.ok) {
			const { message } = await response.json();
			throw new Error(message);
		}
		const { data } = await response.json();
		return data;
	},
	deleteExpenseFile: async (slug: string, expenseId: string, fileId: string) => {
		const response = await honoClient.bff.files.workspace.expense[":expenseId"].file[
			":fileId"
		].$delete({
			param: { expenseId, fileId },
			query: { workspaceIdOrSlug: slug },
		});
		if (!response.ok) {
			const { message } = await response.json();
			throw new Error(message);
		}
		return true;
	},
};

const workspaces = {
	listSummaries: async () => {
		const response = await honoClient.bff.workspaces.summaries.$get();
		if (!response.ok) {
			throw new Error("Failed to fetch workspace summaries");
		}
		const { data } = await response.json();
		return data;
	},
};

export const apiClient = {
	expenses,
	files,
	workspaces,
};
