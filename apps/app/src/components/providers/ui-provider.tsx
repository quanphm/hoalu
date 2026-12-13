import { bind } from "@hoalu/sound";
import { ToastProvider } from "@hoalu/ui/toast";
import { TooltipProvider } from "@hoalu/ui/tooltip";
import { useEffect } from "react";

import { HapticsProvider } from "./haptics-provider.tsx";

export function UiProvider({ children }: { children: React.ReactNode }) {
	useEffect(() => {
		bind();
	}, []);

	return (
		<HapticsProvider>
			<TooltipProvider>
				<ToastProvider position="bottom-center" timeout={3000}>
					{children}
				</ToastProvider>
			</TooltipProvider>
		</HapticsProvider>
	);
}
