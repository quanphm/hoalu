import type { SoundName } from "#sound/recipes.ts";

/** What each palette sound is — shown in the studio's list, never shipped to the app. */
export const NOTES: Record<SoundName, string> = {
	chime: "Wooden fourth up · default hover",
	sparkle: "Pentatonic run · playful accents",
	droplet: "E5 sliding to A4 · dismiss, delete",
	bloom: "C up to G over a bass · reveal, expand",
	whisper: "Felt tick · dense lists",
	tick: "Menu blip · nav and menu hover",
	press: "Low wooden knock · pointer down",
	release: "Brighter knock · pointer up",
	toggle: "Latch clacks · switches, tabs",
	success: "A-major arpeggio · after an action",
	error: "B down to G · recoverable errors",
	page: "Paper flicks · pages, galleries",
	loading: "Rising fifth · work starting",
	ready: "Fifth stacking up · content loaded",
};
