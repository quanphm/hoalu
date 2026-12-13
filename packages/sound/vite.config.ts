import tailwindcss from "@tailwindcss/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
	root: "studio",
	server: {
		port: 5180,
		strictPort: true,
	},
	plugins: [tailwindcss(), viteReact()],
});
