import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const fromRoot = (path: string) =>
	fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
	resolve: {
		alias: {
			// Match the "@/..." import alias from tsconfig.json.
			"@": fromRoot("./src"),
			// Let unit tests import helpers from server-only modules.
			"server-only": fromRoot("./tests/support/server-only.ts"),
		},
	},
	test: {
		include: ["tests/**/*.test.ts", "tests/**/*.test.tsx"],
	},
});
