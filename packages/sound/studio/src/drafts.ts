import { isSoundName, type SoundRecipe, RECIPES } from "#sound/recipes.ts";

export interface Draft {
	recipe: SoundRecipe;
	/** True for a sound that does not exist in the palette — a candidate waiting to be pasted into `recipes.ts`. */
	custom: boolean;
}

export type Drafts = Record<string, Draft>;

const STORAGE_KEY = "hoalu.sound-studio.drafts";

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null;
}

function isDraft(value: unknown): value is Draft {
	if (!isRecord(value) || !isRecord(value.recipe)) return false;
	return Array.isArray(value.recipe.layers) && typeof value.custom === "boolean";
}

export function loadDrafts(): Drafts {
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		if (!raw) return {};
		const parsed: unknown = JSON.parse(raw);
		if (!isRecord(parsed)) return {};
		const entries = Object.entries(parsed).filter((entry): entry is [string, Draft] =>
			isDraft(entry[1]),
		);
		return Object.fromEntries(entries);
	} catch {
		return {};
	}
}

export function saveDrafts(drafts: Drafts): void {
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(drafts));
	} catch {
		// Private browsing or a full quota: drafts simply stay in memory.
	}
}

export function baseline(name: string): SoundRecipe | null {
	return isSoundName(name) ? RECIPES[name] : null;
}

export function sameRecipe(a: SoundRecipe, b: SoundRecipe): boolean {
	return JSON.stringify(a) === JSON.stringify(b);
}

export function emptyRecipe(): SoundRecipe {
	return {
		masterGain: 0.7,
		layers: [
			{ kind: "tone", waveform: "sine", frequency: 880, attack: 0.004, decay: 0.18, peak: 0.06 },
		],
	};
}
