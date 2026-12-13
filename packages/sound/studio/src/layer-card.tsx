import { PlayIcon, PlusIcon, XIcon } from "@hoalu/icons/phosphor";
import { SelectNative } from "@hoalu/ui/select-native";
import { Button } from "@hoalu/walter/button";

import { Param } from "./param.tsx";

import type { NoiseLayer, SoundLayer, ToneLayer } from "#sound/recipes.ts";

const WAVEFORMS: OscillatorType[] = ["sine", "triangle", "square", "sawtooth"];

const FILTERS: BiquadFilterType[] = [
	"lowpass",
	"highpass",
	"bandpass",
	"notch",
	"peaking",
	"lowshelf",
	"highshelf",
	"allpass",
];

interface LayerCardProps {
	layer: SoundLayer;
	index: number;
	canRemove: boolean;
	onChange: (layer: SoundLayer) => void;
	onRemove: () => void;
	onSolo: () => void;
}

export function LayerCard({ layer, index, canRemove, onChange, onRemove, onSolo }: LayerCardProps) {
	return (
		<div className="border-border bg-background/40 rounded-md border">
			<div className="border-border flex items-center gap-2 border-b px-3 py-1.5">
				<span className="text-xs font-medium">Layer {index + 1}</span>
				<span className="bg-muted text-muted-foreground rounded px-1.5 py-0.5 text-[10px] tracking-wide uppercase">
					{layer.kind}
				</span>
				<div className="ms-auto flex items-center gap-1">
					<Button
						variant="ghost"
						size="icon-sm"
						onClick={onSolo}
						aria-label="Play this layer alone"
						title="Play this layer alone"
					>
						<PlayIcon />
					</Button>
					<Button
						variant="ghost"
						size="icon-sm"
						onClick={onRemove}
						disabled={!canRemove}
						aria-label="Remove layer"
						title="Remove layer"
					>
						<XIcon />
					</Button>
				</div>
			</div>
			<div className="grid grid-cols-2 gap-x-4 gap-y-3 p-3">
				{layer.kind === "tone" ? (
					<ToneFields layer={layer} onChange={onChange} />
				) : (
					<NoiseFields layer={layer} onChange={onChange} />
				)}
				<Param
					label="Offset"
					unit="s"
					min={0}
					max={0.6}
					step={0.001}
					value={layer.offset ?? 0}
					onChange={(offset) => onChange({ ...layer, offset })}
				/>
				<Param
					label="Attack"
					unit="s"
					min={0.001}
					max={0.4}
					step={0.001}
					value={layer.attack}
					onChange={(attack) => onChange({ ...layer, attack })}
				/>
				<Param
					label="Decay"
					unit="s"
					min={0.005}
					max={1.2}
					step={0.005}
					value={layer.decay}
					onChange={(decay) => onChange({ ...layer, decay })}
				/>
				<Param
					label="Peak"
					min={0}
					max={0.4}
					step={0.005}
					value={layer.peak}
					onChange={(peak) => onChange({ ...layer, peak })}
				/>
			</div>
		</div>
	);
}

function ToneFields({
	layer,
	onChange,
}: {
	layer: ToneLayer;
	onChange: (layer: ToneLayer) => void;
}) {
	return (
		<>
			<label className="col-span-2 grid gap-1">
				<span className="text-muted-foreground text-[11px] font-medium">Waveform</span>
				<SelectNative
					className="h-8"
					value={layer.waveform}
					onChange={(event) =>
						onChange({
							...layer,
							waveform: WAVEFORMS.find((item) => item === event.target.value) ?? "sine",
						})
					}
				>
					{WAVEFORMS.map((waveform) => (
						<option key={waveform} value={waveform}>
							{waveform}
						</option>
					))}
				</SelectNative>
			</label>
			<Param
				label="Frequency"
				unit="Hz"
				scale="log"
				min={40}
				max={8000}
				step={1}
				value={layer.frequency}
				onChange={(frequency) => onChange({ ...layer, frequency })}
			/>
			<Param
				label="Detune"
				unit="cents"
				min={-100}
				max={100}
				step={1}
				value={layer.detune ?? 0}
				onChange={(detune) => onChange({ ...layer, detune })}
			/>
			{layer.glideTo === undefined ? (
				<div className="col-span-2">
					<Button
						variant="outline"
						size="xs"
						onClick={() => onChange({ ...layer, glideTo: Math.round(layer.frequency / 2) })}
					>
						<PlusIcon />
						Add glide
					</Button>
				</div>
			) : (
				<>
					<Param
						label="Glide to"
						unit="Hz"
						scale="log"
						min={40}
						max={8000}
						step={1}
						value={layer.glideTo}
						onChange={(glideTo) => onChange({ ...layer, glideTo })}
					/>
					<Param
						label="Glide time"
						unit="s"
						min={0.01}
						max={0.6}
						step={0.005}
						value={layer.glideTime ?? layer.attack + layer.decay}
						onChange={(glideTime) => onChange({ ...layer, glideTime })}
					/>
					<div className="col-span-2">
						<Button
							variant="ghost"
							size="xs"
							onClick={() => {
								const next: ToneLayer = { ...layer };
								delete next.glideTo;
								delete next.glideTime;
								onChange(next);
							}}
						>
							<XIcon />
							Remove glide
						</Button>
					</div>
				</>
			)}
		</>
	);
}

function NoiseFields({
	layer,
	onChange,
}: {
	layer: NoiseLayer;
	onChange: (layer: NoiseLayer) => void;
}) {
	return (
		<>
			<label className="col-span-2 grid gap-1">
				<span className="text-muted-foreground text-[11px] font-medium">Filter</span>
				<SelectNative
					className="h-8"
					value={layer.filterType}
					onChange={(event) =>
						onChange({
							...layer,
							filterType: FILTERS.find((item) => item === event.target.value) ?? "bandpass",
						})
					}
				>
					{FILTERS.map((filter) => (
						<option key={filter} value={filter}>
							{filter}
						</option>
					))}
				</SelectNative>
			</label>
			<Param
				label="Cutoff"
				unit="Hz"
				scale="log"
				min={80}
				max={12000}
				step={10}
				value={layer.filterFrequency}
				onChange={(filterFrequency) => onChange({ ...layer, filterFrequency })}
			/>
			<Param
				label="Q"
				min={0.1}
				max={16}
				step={0.1}
				value={layer.filterQ ?? 1}
				onChange={(filterQ) => onChange({ ...layer, filterQ })}
			/>
		</>
	);
}
