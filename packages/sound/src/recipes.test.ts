import { describe, expect, test } from "bun:test";

import {
	isSoundName,
	layerDuration,
	recipeDuration,
	shimmerTail,
	sounds,
	type SoundRecipe,
	RECIPES,
	SOURCE_STOP_PADDING,
} from "./recipes.ts";

describe("palette", () => {
	test("exposes every recipe as a sound name", () => {
		expect(sounds.length).toBe(Object.keys(RECIPES).length);
		for (const name of sounds) expect(isSoundName(name)).toBe(true);
	});

	test("rejects names that are not in the palette", () => {
		expect(isSoundName("nope")).toBe(false);
		expect(isSoundName("toString")).toBe(false);
		expect(isSoundName(undefined)).toBe(false);
	});

	test("every recipe is audible and finite", () => {
		for (const name of sounds) {
			const recipe = RECIPES[name];
			expect(recipe.layers.length).toBeGreaterThan(0);
			expect(recipe.masterGain).toBeGreaterThan(0);
			expect(recipe.masterGain).toBeLessThanOrEqual(1);
			for (const layer of recipe.layers) {
				expect(layer.attack).toBeGreaterThan(0);
				expect(layer.decay).toBeGreaterThan(0);
				expect(layer.peak).toBeGreaterThan(0);
				expect(layer.peak).toBeLessThanOrEqual(0.5);
			}
		}
	});
});

describe("durations", () => {
	test("a layer ends after its offset, envelope and stop padding", () => {
		expect(
			layerDuration({
				kind: "tone",
				waveform: "sine",
				frequency: 440,
				attack: 0.01,
				decay: 0.2,
				peak: 0.1,
				offset: 0.5,
			}),
		).toBeCloseTo(0.76);
		expect(
			layerDuration({
				kind: "tone",
				waveform: "sine",
				frequency: 440,
				attack: 0.01,
				decay: 0.2,
				peak: 0.1,
			}),
		).toBeCloseTo(0.26);
	});

	test("no shimmer means no tail", () => {
		expect(shimmerTail(undefined)).toBe(0);
		expect(shimmerTail({ delay: 0.1, feedback: 0, wet: 0.2, lowpass: 4000 })).toBe(0);
	});

	test("a louder feedback keeps the tail audible for longer", () => {
		const quiet = shimmerTail({ delay: 0.1, feedback: 0.2, wet: 0.2, lowpass: 4000 });
		const loud = shimmerTail({ delay: 0.1, feedback: 0.5, wet: 0.2, lowpass: 4000 });
		expect(quiet).toBeGreaterThan(0);
		expect(loud).toBeGreaterThan(quiet);
	});

	test("a recipe lasts at least as long as its longest layer", () => {
		for (const name of sounds) {
			const recipe = RECIPES[name];
			const longest = Math.max(...recipe.layers.map(layerDuration));
			expect(recipeDuration(recipe)).toBeGreaterThanOrEqual(longest);
		}
	});

	test("the tail is included in the recipe duration", () => {
		const recipe: SoundRecipe = {
			masterGain: 0.5,
			layers: [
				{ kind: "tone", waveform: "sine", frequency: 440, attack: 0.01, decay: 0.2, peak: 0.1 },
			],
			shimmer: { delay: 0.1, feedback: 0.25, wet: 0.2, lowpass: 4000 },
		};
		const body = 0.01 + 0.2 + SOURCE_STOP_PADDING;
		expect(recipeDuration(recipe)).toBeCloseTo(body + shimmerTail(recipe.shimmer) + 0.05);
	});
});
