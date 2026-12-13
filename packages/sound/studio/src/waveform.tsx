import { useEffect, useRef, useState } from "react";

import { renderOffline } from "#sound/engine.ts";
import { recipeDuration, type SoundRecipe } from "#sound/recipes.ts";

import { formatDuration } from "./format.ts";

const COLUMNS = 240;

function computePeaks(data: Float32Array, columns: number): Float32Array {
	const peaks = new Float32Array(columns);
	const bucket = Math.max(1, Math.floor(data.length / columns));
	let loudest = 0;
	for (let column = 0; column < columns; column++) {
		let peak = 0;
		const start = column * bucket;
		for (let i = start; i < Math.min(start + bucket, data.length); i++) {
			const value = Math.abs(data[i] ?? 0);
			if (value > peak) peak = value;
		}
		peaks[column] = peak;
		if (peak > loudest) loudest = peak;
	}
	if (loudest > 0) {
		for (let column = 0; column < columns; column++) peaks[column] /= loudest;
	}
	return peaks;
}

function draw(canvas: HTMLCanvasElement | null, peaks: Float32Array | null): void {
	if (!canvas || !peaks) return;
	const dpr = window.devicePixelRatio || 1;
	const width = canvas.clientWidth;
	const height = canvas.clientHeight;
	if (width === 0 || height === 0) return;

	canvas.width = Math.round(width * dpr);
	canvas.height = Math.round(height * dpr);
	const context = canvas.getContext("2d");
	if (!context) return;
	context.scale(dpr, dpr);
	context.clearRect(0, 0, width, height);
	context.fillStyle = getComputedStyle(canvas).color;

	const middle = height / 2;
	const slot = width / peaks.length;
	for (let index = 0; index < peaks.length; index++) {
		const peak = peaks[index];
		if (peak < 0.008) continue;
		const amplitude = Math.max(0.75, peak * (middle - 2));
		// Quiet columns fade instead of drawing the shimmer tail as a flat dotted line.
		context.globalAlpha = Math.min(1, 0.2 + peak * 1.6);
		context.fillRect(index * slot, middle - amplitude, Math.max(1, slot - 0.75), amplitude * 2);
	}
	context.globalAlpha = 1;
}

/** The rendered envelope of a recipe — what the sound looks like, not just what it sounds like. */
export function Waveform({ recipe }: { recipe: SoundRecipe }) {
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const [peaks, setPeaks] = useState<Float32Array | null>(null);
	const [duration, setDuration] = useState(() => recipeDuration(recipe));

	useEffect(() => {
		let cancelled = false;
		const timer = setTimeout(() => {
			renderOffline(recipe).then(
				(buffer) => {
					if (cancelled) return;
					setPeaks(computePeaks(buffer.getChannelData(0), COLUMNS));
					setDuration(buffer.duration);
				},
				() => {
					// A recipe that cannot be rendered offline simply keeps its previous shape.
				},
			);
		}, 90);

		return () => {
			cancelled = true;
			clearTimeout(timer);
		};
	}, [recipe]);

	useEffect(() => {
		draw(canvasRef.current, peaks);
	}, [peaks]);

	useEffect(() => {
		const canvas = canvasRef.current;
		const observer = new ResizeObserver(() => draw(canvas, peaks));
		if (canvas) observer.observe(canvas);
		return () => {
			observer.disconnect();
		};
	}, [peaks]);

	return (
		<div className="border-border bg-card/60 overflow-hidden rounded-lg border">
			<div className="text-muted-foreground flex items-center justify-between px-3 py-2 text-[11px]">
				<span className="font-medium">Waveform</span>
				<span className="font-mono tabular-nums">{formatDuration(duration)}</span>
			</div>
			<canvas ref={canvasRef} className="text-chart-2 h-24 w-full" />
		</div>
	);
}
