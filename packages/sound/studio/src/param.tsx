import { useId, useState } from "react";

import { formatValue, roundToStep } from "./format.ts";

type Scale = "linear" | "log";

interface ParamProps {
	label: string;
	value: number;
	min: number;
	max: number;
	step: number;
	onChange: (value: number) => void;
	scale?: Scale;
	unit?: string;
}

function toPosition(value: number, min: number, max: number, scale: Scale): number {
	const clamped = Math.min(max, Math.max(min, value));
	if (scale === "log") return Math.log(clamped / min) / Math.log(max / min);
	return (clamped - min) / (max - min);
}

function fromPosition(position: number, min: number, max: number, scale: Scale): number {
	if (scale === "log") return min * (max / min) ** position;
	return min + position * (max - min);
}

function NumberInput({
	value,
	step,
	min,
	max,
	onChange,
}: Pick<ParamProps, "value" | "step" | "min" | "max" | "onChange">) {
	const [draft, setDraft] = useState<string | null>(null);

	const commit = () => {
		if (draft === null) return;
		const parsed = Number(draft);
		if (Number.isFinite(parsed)) {
			onChange(roundToStep(Math.min(max, Math.max(min, parsed)), step));
		}
		setDraft(null);
	};

	return (
		<input
			value={draft ?? formatValue(value, step)}
			inputMode="decimal"
			aria-label="value"
			className="text-foreground hover:border-border focus:border-ring w-16 shrink-0 rounded-sm border border-transparent bg-transparent px-1 py-0 text-right font-mono text-[11px] tabular-nums outline-none"
			onFocus={(event) => {
				setDraft(formatValue(value, step));
				event.currentTarget.select();
			}}
			onChange={(event) => setDraft(event.target.value)}
			onBlur={commit}
			onKeyDown={(event) => {
				if (event.key === "Enter") event.currentTarget.blur();
			}}
		/>
	);
}

/** One knob: a slider you sweep to hear the change, and a number you type to land on it exactly. */
export function Param({
	label,
	value,
	min,
	max,
	step,
	onChange,
	scale = "linear",
	unit,
}: ParamProps) {
	const id = useId();

	return (
		<div className="grid gap-1">
			<div className="flex items-baseline justify-between gap-2">
				<label htmlFor={id} className="text-muted-foreground text-[11px] font-medium">
					{label}
					{unit ? <span className="text-muted-foreground/60"> · {unit}</span> : null}
				</label>
				<NumberInput value={value} step={step} min={min} max={max} onChange={onChange} />
			</div>
			<input
				id={id}
				type="range"
				className="slider"
				min={0}
				max={1}
				step={0.0001}
				value={toPosition(value, min, max, scale)}
				onChange={(event) =>
					onChange(roundToStep(fromPosition(Number(event.target.value), min, max, scale), step))
				}
			/>
		</div>
	);
}
