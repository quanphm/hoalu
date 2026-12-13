import { WaveformIcon } from "@hoalu/icons/phosphor";
import { Switch } from "@hoalu/ui/switch";
import { useEffect, useMemo, useRef, useState } from "react";

import { onPlay, play, preview, setEnabled, setVolume } from "#sound/engine.ts";
import { type SoundLayer, type SoundRecipe, RECIPES, sounds } from "#sound/recipes.ts";

import {
	baseline,
	type Drafts,
	emptyRecipe,
	loadDrafts,
	saveDrafts,
	sameRecipe,
} from "./drafts.ts";
import { NOTES } from "./notes.ts";
import { Palette, type PaletteItem } from "./palette.tsx";
import { RecipeEditor } from "./recipe-editor.tsx";
import { serializeRecipe } from "./serialize.ts";

interface LogEntry {
	id: string;
	label: string;
}

function recipeFor(name: string, drafts: Drafts): SoundRecipe {
	const draft = drafts[name];
	if (draft) return draft.recipe;
	return baseline(name) ?? emptyRecipe();
}

function uniqueName(base: string, drafts: Drafts): string {
	let name = base;
	let index = 2;
	while (Object.hasOwn(drafts, name) || Object.hasOwn(RECIPES, name)) {
		name = `${base}-${index}`;
		index += 1;
	}
	return name;
}

export function Studio() {
	const [drafts, setDrafts] = useState<Drafts>(loadDrafts);
	const [selected, setSelected] = useState<string>(sounds[0]);
	const [soundOn, setSoundOn] = useState(true);
	const [autoPreview, setAutoPreview] = useState(true);
	const [volume, setVolumeState] = useState(1);
	const [copied, setCopied] = useState(false);
	const [log, setLog] = useState<LogEntry[]>([]);
	const copyTimer = useRef(0);
	const previewTimer = useRef(0);

	const draft = drafts[selected];
	const recipe = recipeFor(selected, drafts);
	const isCustom = draft?.custom ?? false;
	const base = baseline(selected);
	const isModified =
		!isCustom && base !== null && draft !== undefined && !sameRecipe(draft.recipe, base);

	useEffect(() => {
		saveDrafts(drafts);
	}, [drafts]);

	useEffect(() => {
		setEnabled(soundOn);
	}, [soundOn]);

	useEffect(() => {
		setVolume(volume);
	}, [volume]);

	useEffect(() => {
		return onPlay((event) => {
			setLog((previous) =>
				[{ id: crypto.randomUUID(), label: event.label }, ...previous].slice(0, 10),
			);
		});
	}, []);

	useEffect(() => {
		return () => {
			window.clearTimeout(previewTimer.current);
		};
	}, []);

	const sections = useMemo(() => {
		const palette: PaletteItem[] = sounds.map((name) => ({
			name,
			note: NOTES[name],
			edited: !drafts[name]?.custom && drafts[name] !== undefined,
		}));
		const custom: PaletteItem[] = Object.entries(drafts)
			.filter(([, item]) => item.custom)
			.map(([name]) => ({ name, note: "Local draft", edited: false }));

		return custom.length === 0
			? [{ title: "Palette", items: palette }]
			: [
					{ title: "Drafts", items: custom },
					{ title: "Palette", items: palette },
				];
	}, [drafts]);

	const updateRecipe = (next: SoundRecipe) => {
		setDrafts((previous) => ({
			...previous,
			[selected]: {
				recipe: next,
				custom: previous[selected]?.custom ?? !Object.hasOwn(RECIPES, selected),
			},
		}));
		if (autoPreview) {
			window.clearTimeout(previewTimer.current);
			previewTimer.current = window.setTimeout(() => preview(next, selected), 160);
		}
	};

	const select = (name: string) => {
		preview(name === selected ? recipe : recipeFor(name, drafts), name);
		setSelected(name);
	};

	const rename = (raw: string) => {
		const next = raw.replace(/[^a-zA-Z0-9-]/g, "-");
		if (!next || next === selected) return;
		if (Object.hasOwn(drafts, next) || Object.hasOwn(RECIPES, next)) return;
		setDrafts((previous) => {
			const { [selected]: moving, ...rest } = previous;
			return moving ? { ...rest, [next]: moving } : previous;
		});
		setSelected(next);
	};

	const reset = () => {
		setDrafts((previous) => {
			const next = { ...previous };
			delete next[selected];
			return next;
		});
		if (isCustom) setSelected(sounds[0]);
	};

	const duplicate = () => {
		const name = uniqueName(`${selected}-copy`, drafts);
		setDrafts((previous) => ({
			...previous,
			[name]: { recipe: structuredClone(recipe), custom: true },
		}));
		setSelected(name);
	};

	const create = () => {
		const name = uniqueName("untitled", drafts);
		setDrafts((previous) => ({
			...previous,
			[name]: { recipe: emptyRecipe(), custom: true },
		}));
		setSelected(name);
	};

	const copy = async () => {
		await navigator.clipboard.writeText(serializeRecipe(selected, recipe));
		play("success");
		setCopied(true);
		window.clearTimeout(copyTimer.current);
		copyTimer.current = window.setTimeout(() => setCopied(false), 1500);
	};

	const solo = (layer: SoundLayer) => {
		preview({ masterGain: recipe.masterGain, layers: [layer], shimmer: recipe.shimmer }, "layer");
	};

	return (
		<div className="flex h-dvh flex-col">
			<header className="border-border flex min-h-12 shrink-0 flex-wrap items-center gap-3 border-b px-4 py-2">
				<WaveformIcon className="text-primary size-5" />
				<div className="flex items-baseline gap-2">
					<h1 className="text-sm font-semibold">Sound Studio</h1>
					<span className="text-muted-foreground hidden font-mono text-[11px] sm:inline">
						@hoalu/sound
					</span>
				</div>
				<div className="ms-auto flex items-center gap-4">
					<div className="hidden items-center gap-2 sm:flex">
						<span className="text-muted-foreground text-[11px]">Vol</span>
						<input
							type="range"
							aria-label="Volume"
							className="slider w-24"
							min={0}
							max={1}
							step={0.01}
							value={volume}
							onChange={(event) => setVolumeState(Number(event.target.value))}
						/>
					</div>
					<div className="flex items-center gap-2 text-[11px]">
						<Switch checked={soundOn} onCheckedChange={setSoundOn} aria-label="Sound" />
						Sound
					</div>
					<div className="flex items-center gap-2 text-[11px]">
						<Switch
							checked={autoPreview}
							onCheckedChange={setAutoPreview}
							aria-label="Auto-preview"
						/>
						Auto-preview
					</div>
				</div>
			</header>

			<div className="flex min-h-0 flex-1">
				<aside className="border-border hidden w-64 shrink-0 border-e md:block">
					<Palette sections={sections} selected={selected} onSelect={select} onCreate={create} />
				</aside>
				<main className="min-w-0 flex-1 overflow-y-auto p-4 md:p-6">
					<details className="border-border bg-card/40 mb-4 rounded-lg border md:hidden">
						<summary className="cursor-pointer px-3 py-2 text-xs font-medium">Sounds</summary>
						<div className="max-h-72 overflow-y-auto">
							<Palette
								sections={sections}
								selected={selected}
								onSelect={select}
								onCreate={create}
							/>
						</div>
					</details>
					<RecipeEditor
						name={selected}
						recipe={recipe}
						isCustom={isCustom}
						isModified={isModified}
						copied={copied}
						onChange={updateRecipe}
						onRename={rename}
						onPreview={() => preview(recipe, selected)}
						onSolo={solo}
						onReset={reset}
						onDuplicate={duplicate}
						onCopy={copy}
					/>
				</main>
			</div>

			<footer className="border-border text-muted-foreground flex h-9 shrink-0 items-center gap-3 border-t px-4 text-[11px]">
				<span className="text-muted-foreground/60 shrink-0 tracking-wider uppercase">Recent</span>
				<ul className="flex min-w-0 items-center gap-2 overflow-hidden">
					{log.length === 0 ? <li className="text-muted-foreground/40">nothing yet</li> : null}
					{log.map((entry) => (
						<li key={entry.id} className="shrink-0 font-mono">
							{entry.label}
						</li>
					))}
				</ul>
				<span className="text-muted-foreground/50 ms-auto hidden shrink-0 font-mono lg:block">
					data-sound-hover · press · release · toggle
				</span>
			</footer>
		</div>
	);
}
