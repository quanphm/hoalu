import { CheckIcon, CopyIcon } from "@hoalu/icons/phosphor";
import { Input } from "@hoalu/ui/input";
import { Tooltip, TooltipContent, TooltipTrigger } from "@hoalu/ui/tooltip";
import { cn } from "@hoalu/ui/utils";
import { useId, useRef, useState } from "react";

import { playConfirmSound } from "#app/lib/sound-effects.ts";

export function InputWithCopy({ value }: { value: string }) {
	const id = useId();
	const [copied, setCopied] = useState<boolean>(false);
	const inputRef = useRef<HTMLInputElement>(null);

	const handleCopy = () => {
		if (inputRef.current) {
			void navigator.clipboard.writeText(inputRef.current.value);
			playConfirmSound();
			setCopied(true);
			setTimeout(() => setCopied(false), 1500);
		}
	};

	return (
		<div className="relative">
			<Input
				ref={inputRef}
				id={id}
				className="bg-muted pe-9"
				type="text"
				defaultValue={value}
				readOnly
			/>
			<Tooltip>
				<TooltipTrigger
					render={
						<button
							type="button"
							onClick={handleCopy}
							className="text-muted-foreground/80 hover:text-foreground focus-visible:text-foreground focus-visible:outline-ring/70 absolute inset-y-0 end-0 flex h-full w-9 cursor-pointer items-center justify-center rounded-e-lg border border-transparent outline-offset-2 focus-visible:outline-2 disabled:pointer-events-none disabled:cursor-not-allowed"
							aria-label={copied ? "Copied" : "Copy to clipboard"}
							disabled={copied}
						/>
					}
				>
					<div
						className={cn("transition-all", copied ? "scale-100 opacity-100" : "scale-0 opacity-0")}
					>
						<CheckIcon className="size-4 text-emerald-500" aria-hidden="true" />
					</div>
					<div
						className={cn(
							"absolute transition-all",
							copied ? "scale-0 opacity-0" : "scale-100 opacity-100",
						)}
					>
						<CopyIcon size={16} strokeWidth={2} aria-hidden="true" />
					</div>
				</TooltipTrigger>
				<TooltipContent>Copy to clipboard</TooltipContent>
			</Tooltip>
		</div>
	);
}
