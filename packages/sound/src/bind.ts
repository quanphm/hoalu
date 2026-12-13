/**
 * Declarative binding: one `bind()` call wires up every element carrying a `data-sound-*` attribute.
 *
 *   data-sound-hover    → plays on pointerenter (fine pointer, throttled)
 *   data-sound-press    → plays on pointerdown
 *   data-sound-release  → plays on pointerup
 *   data-sound-toggle   → plays on click
 *
 * The attribute value names the sound; leaving it empty uses the interaction's default. Listeners
 * are delegated and resolve their attribute when the event fires, so later DOM additions, removals
 * and clones work without rescanning.
 */

import { play } from "#sound/engine.ts";
import { isSoundName, type SoundName } from "#sound/recipes.ts";

const HOVER_GAP_MS = 150;

const boundRoots = new WeakSet<ParentNode>();
const handledEvents = new WeakSet<Event>();
let lastHoverAt = Number.NEGATIVE_INFINITY;

function resolve(element: Element, attribute: string, fallback: SoundName): SoundName {
	const requested = element.getAttribute(attribute);
	return isSoundName(requested) ? requested : fallback;
}

function usesFinePointer(): boolean {
	return (
		typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches
	);
}

function isMouse(event: Event): boolean {
	return event instanceof PointerEvent && event.pointerType === "mouse" && usesFinePointer();
}

function findTarget(root: ParentNode, event: Event, attribute: string): Element | null {
	if (!(event.target instanceof Element)) return null;
	const element = event.target.closest(`[${attribute}]`);
	return element && root.contains(element) ? element : null;
}

function listen(
	root: ParentNode,
	eventName: string,
	attribute: string,
	fallback: SoundName,
	mouseOnly = false,
): void {
	root.addEventListener(
		eventName,
		(event) => {
			const element = findTarget(root, event, attribute);
			if (!element || handledEvents.has(event)) return;
			if (mouseOnly && !isMouse(event)) return;
			if (eventName === "pointerenter") {
				const related = "relatedTarget" in event ? event.relatedTarget : null;
				if (related instanceof Node && element.contains(related)) return;
				const now = performance.now();
				if (now - lastHoverAt < HOVER_GAP_MS) return;
				lastHoverAt = now;
			}
			handledEvents.add(event);
			play(resolve(element, attribute, fallback));
		},
		true,
	);
}

/** Delegates every `data-sound-*` interaction under `root` (default: the document). Idempotent. */
export function bind(root?: ParentNode): void {
	if (typeof document === "undefined") return;
	const scope = root ?? document;
	if (boundRoots.has(scope)) return;
	boundRoots.add(scope);

	listen(scope, "pointerenter", "data-sound-hover", "chime", true);
	listen(scope, "pointerdown", "data-sound-press", "press");
	listen(scope, "pointerup", "data-sound-release", "release");
	listen(scope, "click", "data-sound-toggle", "toggle");
}
