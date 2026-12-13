import {
	ArrowCounterClockwiseIcon,
	CopyIcon,
	CopySimpleIcon,
	PlayIcon,
	PlusIcon,
	XIcon,
} from "@hoalu/icons/phosphor";
import { Button } from "@hoalu/walter/button";

import {
	type Shimmer,
	type SoundLayer,
	type SoundRecipe,
	isSoundName,
	recipeDuration,
} from "#sound/recipes.ts";

import { formatDuration } from "./format.ts";
import { LayerCard } from "./layer-card.tsx";
import { NOTES } from "./notes.ts";
import { Param } from "./param.tsx";
import { serializeRecipe } from "./serialize.ts";
import { Waveform } from "./waveform.tsx";

interface RecipeEditorProps {
	name: string;
	recipe: SoundRecipe;
	isCustom: boolean;
	isModified: boolean;
	copied: boolean;
	onChange: (recipe: SoundRecipe) => void;
	onRename: (name: string) => void;
	onPreview: () => void;
	onSolo: (layer: SoundLayer) => void;
	onReset: () => void;
	onDuplicate: () => void;
	onCopy: () => void;
}

export function RecipeEditor({
	name,
	recipe,
	isCustom,
	isModified,
	copied,
	onChange,
	onRename,
	onPreview,
	onSolo,
	onReset,
	onDuplicate,
	onCopy,
}: RecipeEditorProps) {
	const note = isSoundName(name) ? NOTES[name] : "Local draft";

	const updateLayer = (index: number, layer: SoundLayer) => {
		onChange({ ...recipe, layers: recipe.layers.map((item, i) => (i === index ? layer : item)) });
	};

	const addLayer = (kind: SoundLayer["kind"]) => {
		const layer: SoundLayer =
			kind === "tone"
				? { kind: "tone", waveform: "sine", frequency: 880, attack: 0.005, decay: 0.2, peak: 0.06 }
				: {
						kind: "noise",
						filterType: "bandpass",
						filterFrequency: 3000,
						filterQ: 1.4,
						attack: 0.002,
						decay: 0.03,
						peak: 0.1,
					};
		onChange({ ...recipe, layers: [...recipe.layers, layer] });
	};

	return (
		<div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
			<header className="flex flex-wrap items-start justify-between gap-4">
				<div className="grid min-w-0 gap-1">
					{isCustom ? (
						<input
							value={name}
							aria-label="Sound name"
							spellCheck={false}
							onChange={(event) => onRename(event.target.value)}
							className="focus-visible:border-ring w-full min-w-0 border-b border-transparent bg-transparent text-xl font-semibold outline-none"
						/>
					) : (
						<h1 className="text-xl font-semibold">{name}</h1>
					)}
					<p className="text-muted-foreground text-xs">
						{isCustom
							? "Local draft · copy the recipe into src/recipes.ts to ship it"
							: isModified
								? `${note} · edited locally`
								: note}
					</p>
					<p className="text-muted-foreground/70 font-mono text-[11px]">
						{recipe.layers.length} layer{recipe.layers.length === 1 ? "" : "s"} ·{" "}
						{formatDuration(recipeDuration(recipe))} total
					</p>
				</div>
				<div className="flex flex-wrap items-center gap-2">
					<Button onClick={onPreview}>
						<PlayIcon weight="fill" />
						Play
					</Button>
					<Button variant="outline" onClick={onCopy}>
						<CopyIcon />
						{copied ? "Copied" : "Copy TS"}
					</Button>
					<Button variant="outline" onClick={onDuplicate}>
						<CopySimpleIcon />
						Duplicate
					</Button>
					<Button variant="ghost" onClick={onReset}>
						<ArrowCounterClockwiseIcon />
						Reset
					</Button>
				</div>
			</header>

			<Waveform recipe={recipe} />

			<Panel title="Output">
				<div className="grid grid-cols-2 gap-x-4 gap-y-3">
					<Param
						label="Master gain"
						min={0}
						max={1}
						step={0.01}
						value={recipe.masterGain}
						onChange={(masterGain) => onChange({ ...recipe, masterGain })}
					/>
					<div className="col-span-2">
						{recipe.shimmer ? (
							<ShimmerEditor
								shimmer={recipe.shimmer}
								onChange={(shimmer) => onChange({ ...recipe, shimmer })}
								onRemove={() => {
									const next = { ...recipe };
									delete next.shimmer;
									onChange(next);
								}}
							/>
						) : (
							<Button
								variant="outline"
								size="xs"
								onClick={() =>
									onChange({
										...recipe,
										shimmer: { delay: 0.11, feedback: 0.22, wet: 0.16, lowpass: 4000 },
									})
								}
							>
								<PlusIcon />
								Add echo tail
							</Button>
						)}
					</div>
				</div>
			</Panel>

			<Panel
				title="Layers"
				actions={
					<div className="flex items-center gap-1">
						<Button variant="ghost" size="xs" onClick={() => addLayer("tone")}>
							<PlusIcon />
							Tone
						</Button>
						<Button variant="ghost" size="xs" onClick={() => addLayer("noise")}>
							<PlusIcon />
							Noise
						</Button>
					</div>
				}
			>
				<div className="grid gap-2">
					{recipe.layers.map((layer, index) => (
						<LayerCard
							// Layers are positional — there is no reorder, and every edit replaces the object,
							// so a content key would remount the row (and drop focus) on each slider step.
							// oxlint-disable-next-line react/no-array-index-key
							key={index}
							layer={layer}
							index={index}
							canRemove={recipe.layers.length > 1}
							onChange={(next) => updateLayer(index, next)}
							onRemove={() =>
								onChange({ ...recipe, layers: recipe.layers.filter((_, i) => i !== index) })
							}
							onSolo={() => onSolo(layer)}
						/>
					))}
				</div>
			</Panel>

			<Panel title="Recipe">
				<pre className="text-muted-foreground overflow-x-auto font-mono text-[11px] leading-relaxed">
					{serializeRecipe(name, recipe)}
				</pre>
			</Panel>
		</div>
	);
}

function ShimmerEditor({
	shimmer,
	onChange,
	onRemove,
}: {
	shimmer: Shimmer;
	onChange: (shimmer: Shimmer) => void;
	onRemove: () => void;
}) {
	return (
		<div className="border-border grid gap-3 rounded-md border border-dashed p-3">
			<div className="flex items-center justify-between">
				<span className="text-[11px] font-medium">Shimmer</span>
				<Button variant="ghost" size="xs" onClick={onRemove}>
					<XIcon />
					Remove
				</Button>
			</div>
			<div className="grid grid-cols-2 gap-x-4 gap-y-3">
				<Param
					label="Delay"
					unit="s"
					min={0.01}
					max={0.5}
					step={0.005}
					value={shimmer.delay}
					onChange={(delay) => onChange({ ...shimmer, delay })}
				/>
				<Param
					label="Feedback"
					min={0}
					max={0.9}
					step={0.01}
					value={shimmer.feedback}
					onChange={(feedback) => onChange({ ...shimmer, feedback })}
				/>
				<Param
					label="Wet"
					min={0}
					max={0.6}
					step={0.01}
					value={shimmer.wet}
					onChange={(wet) => onChange({ ...shimmer, wet })}
				/>
				<Param
					label="Lowpass"
					unit="Hz"
					scale="log"
					min={200}
					max={12000}
					step={10}
					value={shimmer.lowpass}
					onChange={(lowpass) => onChange({ ...shimmer, lowpass })}
				/>
			</div>
		</div>
	);
}

function Panel({
	title,
	actions,
	children,
}: {
	title: string;
	actions?: React.ReactNode;
	children: React.ReactNode;
}) {
	return (
		<section className="border-border bg-card/40 overflow-hidden rounded-lg border">
			<header className="border-border flex items-center justify-between gap-2 border-b px-3 py-1.5">
				<h2 className="text-[11px] font-medium tracking-wide uppercase">{title}</h2>
				{actions}
			</header>
			<div className="p-3">{children}</div>
		</section>
	);
}
