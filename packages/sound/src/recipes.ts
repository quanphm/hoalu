/**
 * The palette. A sound is a recipe — a few layered oscillators and filtered noise, plus an optional
 * echo tail — never an audio file. Adding a sound means adding an entry here; the engine, the
 * declarative binding and the studio all read this object and need no changes.
 *
 * `masterGain` is the loudness the sound actually plays at: peaks are tuned for laptop speakers, and
 * the app's volume preference scales from here. Keep the trim in these numbers — the engine applies
 * no hidden gain, so what the studio plays is what ships.
 *
 * The sound design is ours; the graph it feeds derives from cuelume (MIT) — see `NOTICE.md`.
 */

interface BaseLayer {
	/** Seconds after the trigger that this layer starts. */
	offset?: number;
	/** Fade-in time, in seconds. */
	attack: number;
	/** Fade-out time, seconds, starting right after the attack. */
	decay: number;
	/** Peak volume reached at the end of the attack. */
	peak: number;
}

/** A single note — the building block for chimes, arpeggios and pads. */
export interface ToneLayer extends BaseLayer {
	kind: "tone";
	waveform: OscillatorType;
	frequency: number;
	/** Detune in cents, for a gentle chorus/beating effect between layers. */
	detune?: number;
	/** If set, the pitch glides smoothly from `frequency` to this value. */
	glideTo?: number;
	/** How long the glide takes, in seconds. Defaults to attack + decay. */
	glideTime?: number;
}

/** A soft filtered noise bed — used for breathy, textural layers. */
export interface NoiseLayer extends BaseLayer {
	kind: "noise";
	filterType: BiquadFilterType;
	filterFrequency: number;
	filterQ?: number;
}

export type SoundLayer = ToneLayer | NoiseLayer;

/** A soft, spacious echo tail applied to the whole sound. */
export interface Shimmer {
	delay: number;
	feedback: number;
	wet: number;
	lowpass: number;
}

export interface SoundRecipe {
	masterGain: number;
	layers: SoundLayer[];
	shimmer?: Shimmer;
}

// Equal temperament, A4 = 440. Pitches are named so the intervals in a recipe stay readable —
// a minor third reads as a minor third, and a marimba's fourth partial as `E5 * 4`.
const G3 = 196;
const B3 = 233.08;
const C4 = 261.63;
const E4 = 329.63;
const G4 = 392;
const A4 = 440;
const B4 = 493.88;
const C5 = 523.25;
const E5 = 659.25;
const G5 = 783.99;
const A5 = 880;
const B5 = 987.77;
const CS6 = 1108.73;
const C6 = 1046.5;
const E6 = 1318.51;
const G6 = 1568;
const A6 = 1760;

export const RECIPES = {
	/** Warm wooden fourth up — a mallet click, then a bar ringing at E5 and A5. */
	chime: {
		masterGain: 0.7,
		layers: [
			{
				kind: "noise",
				filterType: "bandpass",
				filterFrequency: 3200,
				filterQ: 1.5,
				attack: 0.001,
				decay: 0.012,
				peak: 0.06,
			},
			{ kind: "tone", waveform: "sine", frequency: E5, attack: 0.004, decay: 0.16, peak: 0.085 },
			{
				kind: "tone",
				waveform: "sine",
				frequency: E5 * 4,
				attack: 0.003,
				decay: 0.07,
				peak: 0.022,
			},
			{
				kind: "tone",
				waveform: "sine",
				frequency: A5,
				offset: 0.075,
				attack: 0.004,
				decay: 0.2,
				peak: 0.07,
			},
			{
				kind: "tone",
				waveform: "sine",
				frequency: A5 * 4,
				offset: 0.075,
				attack: 0.003,
				decay: 0.08,
				peak: 0.017,
			},
		],
	},

	/** A pentatonic run up to A6 — triangle body with a faint square edge, like a menu flourish. */
	sparkle: {
		masterGain: 0.62,
		layers: [
			{
				kind: "tone",
				waveform: "triangle",
				frequency: A5,
				attack: 0.003,
				decay: 0.075,
				peak: 0.062,
			},
			{ kind: "tone", waveform: "square", frequency: A5, attack: 0.002, decay: 0.05, peak: 0.017 },
			{
				kind: "tone",
				waveform: "triangle",
				frequency: C6,
				offset: 0.035,
				attack: 0.003,
				decay: 0.075,
				peak: 0.05,
			},
			{
				kind: "tone",
				waveform: "square",
				frequency: C6,
				offset: 0.035,
				attack: 0.002,
				decay: 0.05,
				peak: 0.013,
			},
			{
				kind: "tone",
				waveform: "triangle",
				frequency: E6,
				offset: 0.07,
				attack: 0.003,
				decay: 0.08,
				peak: 0.048,
			},
			{
				kind: "tone",
				waveform: "square",
				frequency: E6,
				offset: 0.07,
				attack: 0.002,
				decay: 0.05,
				peak: 0.012,
			},
			{
				kind: "tone",
				waveform: "triangle",
				frequency: A6,
				offset: 0.105,
				attack: 0.003,
				decay: 0.1,
				peak: 0.045,
			},
			{
				kind: "tone",
				waveform: "square",
				frequency: A6,
				offset: 0.105,
				attack: 0.002,
				decay: 0.06,
				peak: 0.01,
			},
		],
	},

	/** A wooden note sliding E5 down to A4 — the "put it back" gesture, no reverb. */
	droplet: {
		masterGain: 0.7,
		layers: [
			{
				kind: "noise",
				filterType: "lowpass",
				filterFrequency: 1400,
				filterQ: 0.8,
				attack: 0.001,
				decay: 0.012,
				peak: 0.04,
			},
			{
				kind: "tone",
				waveform: "triangle",
				frequency: E5,
				glideTo: A4,
				glideTime: 0.09,
				attack: 0.004,
				decay: 0.17,
				peak: 0.085,
			},
			{ kind: "tone", waveform: "sine", frequency: E4, attack: 0.004, decay: 0.06, peak: 0.03 },
		],
	},

	/** C up to G over a C bass — two bars struck a fifth apart, opening out. */
	bloom: {
		masterGain: 0.7,
		layers: [
			{ kind: "tone", waveform: "sine", frequency: C4, attack: 0.012, decay: 0.3, peak: 0.03 },
			{ kind: "tone", waveform: "sine", frequency: C5, attack: 0.006, decay: 0.26, peak: 0.075 },
			{ kind: "tone", waveform: "sine", frequency: C6, attack: 0.005, decay: 0.12, peak: 0.022 },
			{
				kind: "tone",
				waveform: "sine",
				frequency: G5,
				offset: 0.09,
				attack: 0.006,
				decay: 0.3,
				peak: 0.065,
			},
			{
				kind: "tone",
				waveform: "sine",
				frequency: G5 * 2,
				offset: 0.09,
				attack: 0.005,
				decay: 0.14,
				peak: 0.02,
			},
		],
	},

	/** A felt tick — filtered cloth rather than a tone, for lists that never stop moving. */
	whisper: {
		masterGain: 0.65,
		layers: [
			{
				kind: "noise",
				filterType: "lowpass",
				filterFrequency: 900,
				filterQ: 0.7,
				attack: 0.005,
				decay: 0.06,
				peak: 0.125,
			},
			{ kind: "tone", waveform: "sine", frequency: C5, attack: 0.006, decay: 0.05, peak: 0.03 },
		],
	},

	/** The 16-bit menu blip: a bandpassed click on a C6 triangle, with a square octave over it. */
	tick: {
		masterGain: 0.62,
		layers: [
			{
				kind: "noise",
				filterType: "bandpass",
				filterFrequency: 5000,
				filterQ: 2,
				attack: 0.001,
				decay: 0.008,
				peak: 0.07,
			},
			{
				kind: "tone",
				waveform: "triangle",
				frequency: C6,
				attack: 0.0015,
				decay: 0.03,
				peak: 0.085,
			},
			{
				kind: "tone",
				waveform: "square",
				frequency: C6 * 2,
				attack: 0.001,
				decay: 0.02,
				peak: 0.016,
			},
		],
	},

	/** A key bottoming out: a low bandpassed knock over a G3 thump. */
	press: {
		masterGain: 0.6,
		layers: [
			{
				kind: "noise",
				filterType: "bandpass",
				filterFrequency: 1300,
				filterQ: 1.3,
				attack: 0.001,
				decay: 0.014,
				peak: 0.34,
			},
			{
				kind: "tone",
				waveform: "triangle",
				frequency: G3,
				attack: 0.002,
				decay: 0.03,
				peak: 0.085,
			},
			{ kind: "tone", waveform: "sine", frequency: G4, attack: 0.002, decay: 0.02, peak: 0.028 },
		],
	},

	/** The same key coming back up — same wood, brighter, a G4 with its octave. */
	release: {
		masterGain: 0.6,
		layers: [
			{
				kind: "noise",
				filterType: "bandpass",
				filterFrequency: 2700,
				filterQ: 1.6,
				attack: 0.001,
				decay: 0.012,
				peak: 0.22,
			},
			{
				kind: "tone",
				waveform: "triangle",
				frequency: G4,
				attack: 0.002,
				decay: 0.045,
				peak: 0.065,
			},
			{ kind: "tone", waveform: "sine", frequency: G5, attack: 0.002, decay: 0.03, peak: 0.025 },
		],
	},

	/** Two wooden clacks a beat apart, with a faint square ping — a latch snapping over. */
	toggle: {
		masterGain: 0.6,
		layers: [
			{
				kind: "noise",
				filterType: "bandpass",
				filterFrequency: 1800,
				filterQ: 1.5,
				attack: 0.001,
				decay: 0.012,
				peak: 0.23,
			},
			{
				kind: "noise",
				filterType: "bandpass",
				filterFrequency: 3400,
				filterQ: 1.5,
				offset: 0.03,
				attack: 0.001,
				decay: 0.016,
				peak: 0.17,
			},
			{
				kind: "tone",
				waveform: "square",
				frequency: E5,
				offset: 0.03,
				attack: 0.002,
				decay: 0.03,
				peak: 0.02,
			},
		],
	},

	/** An A major arpeggio — A, C#, E — over an A4 body: an item gained, not a fanfare. */
	success: {
		masterGain: 0.72,
		layers: [
			{
				kind: "noise",
				filterType: "bandpass",
				filterFrequency: 3000,
				filterQ: 1.2,
				attack: 0.001,
				decay: 0.01,
				peak: 0.06,
			},
			{ kind: "tone", waveform: "sine", frequency: A4, attack: 0.006, decay: 0.2, peak: 0.032 },
			{ kind: "tone", waveform: "sine", frequency: A5, attack: 0.004, decay: 0.13, peak: 0.085 },
			{
				kind: "tone",
				waveform: "sine",
				frequency: A5 * 4,
				attack: 0.003,
				decay: 0.06,
				peak: 0.022,
			},
			{
				kind: "tone",
				waveform: "sine",
				frequency: CS6,
				offset: 0.07,
				attack: 0.004,
				decay: 0.15,
				peak: 0.08,
			},
			{
				kind: "tone",
				waveform: "sine",
				frequency: CS6 * 4,
				offset: 0.07,
				attack: 0.003,
				decay: 0.07,
				peak: 0.02,
			},
			{
				kind: "tone",
				waveform: "sine",
				frequency: E6,
				offset: 0.14,
				attack: 0.004,
				decay: 0.24,
				peak: 0.08,
			},
			{
				kind: "tone",
				waveform: "sine",
				frequency: E6 * 4,
				offset: 0.14,
				attack: 0.003,
				decay: 0.1,
				peak: 0.018,
			},
		],
	},

	/** B3 down to G3 — a hollow low refusal, the "you can't do that" bonk without the buzzer. */
	error: {
		masterGain: 0.65,
		layers: [
			{
				kind: "noise",
				filterType: "bandpass",
				filterFrequency: 700,
				filterQ: 1.1,
				attack: 0.001,
				decay: 0.04,
				peak: 0.095,
			},
			{
				kind: "tone",
				waveform: "sine",
				frequency: B3,
				offset: 0.01,
				attack: 0.004,
				decay: 0.11,
				peak: 0.08,
			},
			{
				kind: "tone",
				waveform: "triangle",
				frequency: G3,
				offset: 0.09,
				attack: 0.005,
				decay: 0.17,
				peak: 0.07,
			},
		],
	},

	/** A paper flick, a softer second flick, then a small G6 tick — a leaf turning. */
	page: {
		masterGain: 0.62,
		layers: [
			{
				kind: "noise",
				filterType: "lowpass",
				filterFrequency: 1900,
				filterQ: 0.7,
				attack: 0.004,
				decay: 0.06,
				peak: 0.2,
			},
			{
				kind: "noise",
				filterType: "bandpass",
				filterFrequency: 3600,
				filterQ: 1.2,
				offset: 0.035,
				attack: 0.003,
				decay: 0.05,
				peak: 0.13,
			},
			{
				kind: "tone",
				waveform: "triangle",
				frequency: G6,
				offset: 0.06,
				attack: 0.002,
				decay: 0.035,
				peak: 0.028,
			},
		],
	},

	/** E4 rising a fifth to B4 over a breath of noise — work starting, unresolved on purpose. */
	loading: {
		masterGain: 0.62,
		layers: [
			{
				kind: "noise",
				filterType: "lowpass",
				filterFrequency: 1200,
				filterQ: 0.6,
				attack: 0.02,
				decay: 0.1,
				peak: 0.03,
			},
			{
				kind: "tone",
				waveform: "sine",
				frequency: E4,
				glideTo: B4,
				glideTime: 0.14,
				attack: 0.02,
				decay: 0.16,
				peak: 0.06,
			},
			{
				kind: "tone",
				waveform: "triangle",
				frequency: E4,
				glideTo: B4,
				glideTime: 0.14,
				attack: 0.02,
				decay: 0.14,
				peak: 0.018,
			},
		],
	},

	/** E5 with B5 and E6 stacked above it — an open fifth blooming, the "something appeared" chime. */
	ready: {
		masterGain: 0.68,
		layers: [
			{
				kind: "noise",
				filterType: "bandpass",
				filterFrequency: 3400,
				filterQ: 1.5,
				attack: 0.001,
				decay: 0.01,
				peak: 0.06,
			},
			{ kind: "tone", waveform: "sine", frequency: E5, attack: 0.004, decay: 0.16, peak: 0.085 },
			{
				kind: "tone",
				waveform: "sine",
				frequency: B5,
				offset: 0.02,
				attack: 0.005,
				decay: 0.22,
				peak: 0.055,
			},
			{
				kind: "tone",
				waveform: "sine",
				frequency: E6,
				offset: 0.03,
				attack: 0.005,
				decay: 0.2,
				peak: 0.036,
			},
		],
	},
} satisfies Record<string, SoundRecipe>;

export type SoundName = keyof typeof RECIPES;

export function isSoundName(value: unknown): value is SoundName {
	return typeof value === "string" && Object.hasOwn(RECIPES, value);
}

/** Every sound in the palette, in declaration order. */
export const sounds: readonly SoundName[] = Object.keys(RECIPES).filter(isSoundName);

/** Extra tail kept on a rendered source so its stop never clips a decaying envelope. */
export const SOURCE_STOP_PADDING = 0.05;

const CLEANUP_MARGIN = 0.05;
const INAUDIBLE_GAIN = 0.001;

export function layerDuration(layer: SoundLayer): number {
	return (layer.offset ?? 0) + layer.attack + layer.decay + SOURCE_STOP_PADDING;
}

/** How long the echo tail stays audible, from a feedback of `feedback` and a delay of `delay`. */
export function shimmerTail(shimmer?: Shimmer): number {
	if (!shimmer || shimmer.feedback <= 0) return 0;
	if (shimmer.feedback >= 1) return shimmer.delay;
	return shimmer.delay * (1 + Math.ceil(Math.log(INAUDIBLE_GAIN) / Math.log(shimmer.feedback)));
}

/** Total audible length of a recipe, in seconds — what the studio draws and the engine cleans up after. */
export function recipeDuration(recipe: SoundRecipe): number {
	return (
		Math.max(...recipe.layers.map(layerDuration)) + shimmerTail(recipe.shimmer) + CLEANUP_MARGIN
	);
}
