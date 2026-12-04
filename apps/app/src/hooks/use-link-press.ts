import { useRouterState } from "@tanstack/react-router";
import { useRef, useState } from "react";

interface LinkPress<T extends string> {
	key: T;
	atHref: string;
	down: boolean;
}

export function useLinkPress<T extends string>() {
	const resolvedHref = useRouterState({
		select: (state) => state.resolvedLocation?.href ?? state.location.href,
	});
	const [press, setPress] = useState<LinkPress<T> | null>(null);
	const repeatRef = useRef(false);
	const pendingKey = press && press.atHref === resolvedHref ? press.key : null;

	return {
		pressedKey: press?.down ? press.key : null,
		pendingKey,
		isRepeatPress: () => repeatRef.current,
		pressHandlers: (key: T) => ({
			onPointerDown: () => {
				repeatRef.current = pendingKey === key;
				setPress({ key, atHref: resolvedHref, down: true });
			},
			onPointerUp: (event: React.PointerEvent<HTMLElement>) => {
				const bounds = event.currentTarget.getBoundingClientRect();
				const releasedInside =
					event.clientX >= bounds.left &&
					event.clientX <= bounds.right &&
					event.clientY >= bounds.top &&
					event.clientY <= bounds.bottom;
				setPress((current) => {
					if (current?.key !== key) {
						return current;
					}
					return releasedInside ? { ...current, down: false } : null;
				});
			},
			onPointerCancel: () => setPress((current) => (current?.key === key ? null : current)),
			onPointerLeave: (event: React.PointerEvent<HTMLElement>) =>
				setPress((current) => {
					if (current?.key !== key) {
						return current;
					}
					return event.pointerType === "touch" ? { ...current, down: false } : null;
				}),
		}),
	};
}
