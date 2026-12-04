/**
 * @see - Fundamental - https://tanstack.com/query/v4/docs/framework/react/guides/query-keys#query-keys-are-hashed-deterministically
 * @see - https://tkdodo.eu/blog/effective-react-query-keys#use-query-key-factories
 */

export const authKeys = {
	session: ["session"] as const,
};

export const workspaceKeys = {
	all: ["workspaces"] as const,
	withSlug: (slug: string) => [...workspaceKeys.all, slug] as const,
	logo: (slug: string) => [...workspaceKeys.withSlug(slug), "logo"] as const,
	invitations: (slug: string) => [...workspaceKeys.withSlug(slug), "invitations"] as const,
	summaries: () => [...workspaceKeys.all, "summaries"] as const,
	summary: (id: string) => [...workspaceKeys.all, "summary", id] as const,
};

export const memberKeys = {
	all: (slug: string) => memberKeys["~active"](slug),
	"~active": (slug: string) => [...memberKeys["~withWorkspace"](slug), "active"] as const,
	"~withWorkspace": (slug: string) => [...workspaceKeys.withSlug(slug), "members"] as const,
};

export const fileKeys = {
	all: (slug: string) => fileKeys["~withWorkspace"](slug),
	withId: (slug: string, id: string) => [...fileKeys.all(slug), "id", id] as const,
	"~withWorkspace": (slug: string) => [...workspaceKeys.withSlug(slug), "files"] as const,
};
