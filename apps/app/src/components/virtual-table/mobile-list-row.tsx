import { cn } from "@hoalu/ui/utils";

import type { ReactNode } from "react";

export interface MobileListRowProps {
	primary: ReactNode;
	meta?: ReactNode;
	trailing?: ReactNode;
	className?: string;
}

export function MobileListRow({ primary, meta, trailing, className }: MobileListRowProps) {
	return (
		<div className={cn("flex w-full min-w-0 items-start gap-3 px-4 py-3", className)}>
			<div className="flex min-w-0 flex-1 flex-col gap-0.5">
				<div className="min-w-0 truncate text-sm font-medium">{primary}</div>
				{meta ? <div className="text-muted-foreground min-w-0 truncate text-xs">{meta}</div> : null}
			</div>
			{trailing ? (
				<div className="flex shrink-0 flex-col items-end justify-center gap-1">{trailing}</div>
			) : null}
		</div>
	);
}
