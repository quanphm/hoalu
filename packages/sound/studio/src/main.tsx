import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { Studio } from "./studio.tsx";
import "./styles.css";

const rootElement = document.getElementById("root");

if (rootElement) {
	createRoot(rootElement).render(
		<StrictMode>
			<Studio />
		</StrictMode>,
	);
}
