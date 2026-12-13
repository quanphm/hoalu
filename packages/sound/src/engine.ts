import {
	isSoundName,
	recipeDuration,
	type NoiseLayer,
	type Shimmer,
	type SoundName,
	type SoundRecipe,
	type ToneLayer,
	RECIPES,
	SOURCE_STOP_PADDING,
} from "#sound/recipes.ts";

const NEAR_ZERO = 0.0001;

export interface PlayEvent {
	label: string;
	recipe: SoundRecipe;
}

interface RenderOptions {
	/** Multiplier applied on top of the recipe's own `masterGain`. */
	volume?: number;
	/** Disconnect the render graph once it has finished. Off for offline renders, which die with their context. */
	disconnect?: boolean;
}

let context: AudioContext | null = null;
let enabled = true;
let volume = 1;
const listeners = new Set<(event: PlayEvent) => void>();

function getContext(): AudioContext | null {
	if (context) return context;
	if (typeof window === "undefined") return null;
	const Ctor = window.AudioContext;
	if (!Ctor) return null;
	try {
		context = new Ctor();
	} catch {
		return null;
	}
	return context;
}

/** Enables or disables future playback. The preference itself belongs to the app. */
export function setEnabled(value: boolean): void {
	if (typeof value === "boolean") enabled = value;
}

export function isEnabled(): boolean {
	return enabled;
}

/** Sets the playback volume, 0 to 1. Clamped; the app owns whether to persist it. */
export function setVolume(value: number): void {
	if (!Number.isFinite(value)) return;
	volume = Math.min(1, Math.max(0, value));
}

export function getVolume(): number {
	return volume;
}

/** Subscribes to every sound that actually starts playing. Returns an unsubscribe function. */
export function onPlay(listener: (event: PlayEvent) => void): () => void {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
}

function renderTone(
	context: BaseAudioContext,
	destination: AudioNode,
	layer: ToneLayer,
	startTime: number,
): void {
	const oscillator = context.createOscillator();
	oscillator.type = layer.waveform;
	oscillator.frequency.setValueAtTime(layer.frequency, startTime);
	if (layer.detune) oscillator.detune.value = layer.detune;
	if (layer.glideTo !== undefined) {
		const glideTime = layer.glideTime ?? layer.attack + layer.decay;
		oscillator.frequency.exponentialRampToValueAtTime(layer.glideTo, startTime + glideTime);
	}

	const gain = context.createGain();
	gain.gain.setValueAtTime(NEAR_ZERO, startTime);
	gain.gain.exponentialRampToValueAtTime(layer.peak, startTime + layer.attack);
	gain.gain.exponentialRampToValueAtTime(NEAR_ZERO, startTime + layer.attack + layer.decay);

	oscillator.connect(gain).connect(destination);
	oscillator.start(startTime);
	oscillator.stop(startTime + layer.attack + layer.decay + SOURCE_STOP_PADDING);
}

function renderNoise(
	context: BaseAudioContext,
	destination: AudioNode,
	layer: NoiseLayer,
	startTime: number,
): void {
	const duration = layer.attack + layer.decay + SOURCE_STOP_PADDING;
	const length = Math.max(1, Math.floor(duration * context.sampleRate));
	const buffer = context.createBuffer(1, length, context.sampleRate);
	const data = buffer.getChannelData(0);
	for (let i = 0; i < length; i++) data[i] = 2 * Math.random() - 1;

	const source = context.createBufferSource();
	source.buffer = buffer;

	const filter = context.createBiquadFilter();
	filter.type = layer.filterType;
	filter.frequency.value = layer.filterFrequency;
	if (layer.filterQ !== undefined) filter.Q.value = layer.filterQ;

	const gain = context.createGain();
	gain.gain.setValueAtTime(NEAR_ZERO, startTime);
	gain.gain.exponentialRampToValueAtTime(layer.peak, startTime + layer.attack);
	gain.gain.exponentialRampToValueAtTime(NEAR_ZERO, startTime + layer.attack + layer.decay);

	source.connect(filter).connect(gain).connect(destination);
	source.start(startTime);
	source.stop(startTime + duration);
}

/** A soft echo send off `source`, low-passed and fed back on itself. */
function attachShimmer(
	context: BaseAudioContext,
	source: AudioNode,
	destination: AudioNode,
	shimmer: Shimmer,
): AudioNode[] {
	const delay = context.createDelay(1);
	delay.delayTime.value = shimmer.delay;

	const feedbackFilter = context.createBiquadFilter();
	feedbackFilter.type = "lowpass";
	feedbackFilter.frequency.value = shimmer.lowpass;

	const feedbackGain = context.createGain();
	feedbackGain.gain.value = shimmer.feedback;

	const wetGain = context.createGain();
	wetGain.gain.value = shimmer.wet;

	source.connect(delay);
	delay.connect(feedbackFilter);
	feedbackFilter.connect(feedbackGain);
	feedbackGain.connect(delay);
	feedbackFilter.connect(wetGain);
	wetGain.connect(destination);

	return [delay, feedbackFilter, feedbackGain, wetGain];
}

/**
 * Renders a recipe into `destination`. Exported for the studio: it is also how a recipe is auditioned
 * before it is named, and how the waveform preview is produced through `renderOffline`.
 */
export function renderInto(
	context: BaseAudioContext,
	recipe: SoundRecipe,
	destination: AudioNode,
	startTime = context.currentTime,
	options: RenderOptions = {},
): void {
	const master = context.createGain();
	master.gain.value = recipe.masterGain * (options.volume ?? 1);
	master.connect(destination);

	const shimmerNodes = recipe.shimmer
		? attachShimmer(context, master, destination, recipe.shimmer)
		: [];

	for (const layer of recipe.layers) {
		const layerStart = startTime + (layer.offset ?? 0);
		if (layer.kind === "tone") renderTone(context, master, layer, layerStart);
		else renderNoise(context, master, layer, layerStart);
	}

	if (options.disconnect ?? true) {
		setTimeout(
			() => {
				master.disconnect();
				for (const node of shimmerNodes) node.disconnect();
			},
			recipeDuration(recipe) * 1000,
		);
	}
}

/** Renders a recipe to a buffer without playing it — the studio's waveform preview. */
export async function renderOffline(recipe: SoundRecipe, sampleRate = 44100): Promise<AudioBuffer> {
	const frames = Math.max(1, Math.ceil(Math.max(0.05, recipeDuration(recipe)) * sampleRate));
	const offline = new OfflineAudioContext(1, frames, sampleRate);
	renderInto(offline, recipe, offline.destination, 0, { disconnect: false });
	return offline.startRendering();
}

/**
 * True once the browser has seen a gesture, and also when it does not report activation at all —
 * the check only exists to stay quiet before the first gesture, never to block audio in browsers
 * that cannot answer.
 */
function hasUserActivated(): boolean {
	if (typeof navigator === "undefined") return false;
	const activation = navigator.userActivation;
	return activation ? activation.hasBeenActive : true;
}

function emit(label: string, recipe: SoundRecipe): void {
	for (const listener of listeners) listener({ label, recipe });
}

/** Plays any recipe — the path both `play()` and the studio use. */
export function preview(recipe: SoundRecipe, label = "custom"): void {
	if (!enabled || !hasUserActivated()) return;

	const audioContext = getContext();
	if (!audioContext) return;

	const start = () => {
		if (!enabled || audioContext.state !== "running") return;
		renderInto(audioContext, recipe, audioContext.destination, audioContext.currentTime, {
			volume,
		});
		emit(label, recipe);
	};

	if (audioContext.state === "running") {
		start();
		return;
	}

	try {
		void audioContext.resume().then(start, () => {});
	} catch {
		// Some browsers throw synchronously while audio is still blocked.
	}
}

/**
 * Plays a palette sound immediately. Safe anywhere: it no-ops on the server, when audio is
 * unavailable, and whenever the browser has not seen a user gesture yet.
 */
export function play(name: SoundName = "chime"): void {
	if (!isSoundName(name)) return;
	preview(RECIPES[name], name);
}
