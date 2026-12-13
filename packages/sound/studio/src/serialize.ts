import type { NoiseLayer, SoundLayer, SoundRecipe, ToneLayer } from "#sound/recipes.ts";

const IDENTIFIER = /^[A-Za-z_$][\w$]*$/;

function num(value: number): string {
	return String(Math.round(value * 10000) / 10000);
}

function toneProps(layer: ToneLayer): string[] {
	const props = [
		`kind: "tone"`,
		`waveform: "${layer.waveform}"`,
		`frequency: ${num(layer.frequency)}`,
	];
	if (layer.detune) props.push(`detune: ${num(layer.detune)}`);
	if (layer.glideTo !== undefined) props.push(`glideTo: ${num(layer.glideTo)}`);
	if (layer.glideTime !== undefined) props.push(`glideTime: ${num(layer.glideTime)}`);
	if (layer.offset) props.push(`offset: ${num(layer.offset)}`);
	props.push(
		`attack: ${num(layer.attack)}`,
		`decay: ${num(layer.decay)}`,
		`peak: ${num(layer.peak)}`,
	);
	return props;
}

function noiseProps(layer: NoiseLayer): string[] {
	const props = [
		`kind: "noise"`,
		`filterType: "${layer.filterType}"`,
		`filterFrequency: ${num(layer.filterFrequency)}`,
	];
	if (layer.filterQ !== undefined) props.push(`filterQ: ${num(layer.filterQ)}`);
	if (layer.offset) props.push(`offset: ${num(layer.offset)}`);
	props.push(
		`attack: ${num(layer.attack)}`,
		`decay: ${num(layer.decay)}`,
		`peak: ${num(layer.peak)}`,
	);
	return props;
}

function objectLiteral(props: string[], indent: string): string {
	const inline = `{ ${props.join(", ")} }`;
	if (indent.length * 2 + inline.length <= 100) return inline;
	const body = props.map((prop) => `${indent}\t${prop},`).join("\n");
	return `{\n${body}\n${indent}}`;
}

function layerPropList(layer: SoundLayer): string[] {
	return layer.kind === "tone" ? toneProps(layer) : noiseProps(layer);
}

/**
 * Renders a recipe as the block to paste into `src/recipes.ts` — same shape, same tab indentation,
 * so `oxfmt` has nothing left to do.
 */
export function serializeRecipe(name: string, recipe: SoundRecipe): string {
	const key = IDENTIFIER.test(name) ? name : JSON.stringify(name);
	const layerIndent = "\t\t\t";
	const layers = recipe.layers.map(
		(layer) => `${layerIndent}${objectLiteral(layerPropList(layer), layerIndent)},`,
	);
	const lines = [
		`\t${key}: {`,
		`\t\tmasterGain: ${num(recipe.masterGain)},`,
		"\t\tlayers: [",
		...layers,
		"\t\t],",
	];
	if (recipe.shimmer) {
		const { delay, feedback, wet, lowpass } = recipe.shimmer;
		lines.push(
			`\t\tshimmer: { delay: ${num(delay)}, feedback: ${num(feedback)}, wet: ${num(wet)}, lowpass: ${num(lowpass)} },`,
		);
	}
	lines.push("\t},");
	return lines.join("\n");
}
