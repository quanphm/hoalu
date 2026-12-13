export function decimalsForStep(step: number): number {
	if (!Number.isFinite(step) || step >= 1) return 0;
	const text = String(step);
	const dot = text.indexOf(".");
	return dot === -1 ? 0 : text.length - dot - 1;
}

export function roundToStep(value: number, step: number): number {
	const decimals = decimalsForStep(step);
	return Number((Math.round(value / step) * step).toFixed(decimals + 2));
}

/** A bare, editable number: no grouping, no trailing zeros, no unit. */
export function formatValue(value: number, step: number): string {
	return String(roundToStep(value, step));
}

export function formatDuration(seconds: number): string {
	return `${seconds.toFixed(seconds < 0.1 ? 3 : 2)} s`;
}
