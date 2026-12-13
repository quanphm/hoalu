import { PlusIcon } from "@hoalu/icons/phosphor";
import { cn } from "@hoalu/ui/utils";
import { Button } from "@hoalu/walter/button";

export interface PaletteItem {
	name: string;
	note: string;
	edited: boolean;
}

interface PaletteProps {
	sections: { title: string; items: PaletteItem[] }[];
	selected: string;
	onSelect: (name: string) => void;
	onCreate: () => void;
}

export function Palette({ sections, selected, onSelect, onCreate }: PaletteProps) {
	return (
		<div className="flex h-full flex-col">
			<nav className="flex-1 overflow-y-auto p-2">
				{sections.map((section) => (
					<div key={section.title} className="mb-4">
						<h2 className="text-muted-foreground px-2 pb-1 text-[10px] font-medium tracking-wider uppercase">
							{section.title}
						</h2>
						<ul>
							{section.items.map((item) => {
								const active = item.name === selected;
								return (
									<li key={item.name}>
										<button
											type="button"
											onClick={() => onSelect(item.name)}
											className={cn(
												"flex w-full flex-col gap-0.5 rounded-md px-2 py-1.5 text-left transition-colors",
												active
													? "bg-accent text-accent-foreground"
													: "hover:bg-accent/50 text-muted-foreground hover:text-foreground",
											)}
										>
											<span className="flex items-center gap-1.5">
												<span className="truncate text-[13px] font-medium">{item.name}</span>
												{item.edited ? (
													<span className="bg-primary ms-auto size-1.5 shrink-0 rounded-full" />
												) : null}
											</span>
											<span className="text-muted-foreground/70 truncate text-[10px]">
												{item.note}
											</span>
										</button>
									</li>
								);
							})}
						</ul>
					</div>
				))}
			</nav>
			<div className="border-border border-t p-2">
				<Button variant="outline" size="sm" className="w-full" onClick={onCreate}>
					<PlusIcon />
					New sound
				</Button>
			</div>
		</div>
	);
}
