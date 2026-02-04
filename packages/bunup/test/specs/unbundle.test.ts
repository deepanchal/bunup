import { beforeEach, describe, expect, it } from "bun:test";
import { cleanProjectDir, createProject, runBuild, validateBuildFiles } from "../utils";

describe("unbundle mode", () => {
	beforeEach(() => {
		cleanProjectDir();
	});

	it("should transpile each file individually", async () => {
		createProject({
			"src/index.ts": `import { helper } from './utils/helper';
export { helper };`,
			"src/utils/helper.ts": "export const helper = () => 'helper';",
		});

		const result = await runBuild({
			entry: ["src/**/*.ts"],
			format: "esm",
			unbundle: true,
			sourceBase: "./src",
		});

		expect(result.success).toBe(true);
		expect(
			validateBuildFiles(result, {
				expectedFiles: ["index.mjs", "helper.mjs"],
			}),
		).toBe(true);

		// Verify directory structure is preserved
		expect(result.files.some((f) => f.path.includes("utils/helper"))).toBe(true);

		// Verify imports are preserved as relative imports
		const indexFile = result.files.find((f) => f.path.includes("index.mjs"));
		expect(indexFile?.content).toContain("./utils/helper");
	});

	it("should work with multiple formats", async () => {
		createProject({
			"src/index.ts": "export const x = 1;",
			"src/utils.ts": "export const y = 2;",
		});

		const result = await runBuild({
			entry: ["src/**/*.ts"],
			format: ["esm", "cjs"],
			unbundle: true,
			sourceBase: "./src",
		});

		expect(result.success).toBe(true);
		expect(
			validateBuildFiles(result, {
				expectedFiles: ["index.mjs", "utils.mjs", "index.js", "utils.js"],
			}),
		).toBe(true);
	});

	it("should not create shared chunks", async () => {
		createProject({
			"src/a.ts": `import { shared } from './shared';
export { shared };`,
			"src/b.ts": `import { shared } from './shared';
export { shared };`,
			"src/shared.ts": "export const shared = 'shared';",
		});

		const result = await runBuild({
			entry: ["src/**/*.ts"],
			format: "esm",
			unbundle: true,
			sourceBase: "./src",
		});

		expect(result.success).toBe(true);
		// Should NOT have shared chunks folder
		expect(result.files.some((f) => f.path.includes("shared/chunk"))).toBe(false);
		// Should have all source files as separate outputs
		expect(
			validateBuildFiles(result, {
				expectedFiles: ["a.mjs", "b.mjs", "shared.mjs"],
			}),
		).toBe(true);
	});

	it("should work with DTS generation", async () => {
		createProject({
			"src/index.ts": "export type Foo = string;",
			"src/utils/helper.ts": "export type Bar = number;",
		});

		const result = await runBuild({
			entry: ["src/**/*.ts"],
			format: "esm",
			unbundle: true,
			dts: true,
			sourceBase: "./src",
		});

		expect(result.success).toBe(true);
		expect(
			validateBuildFiles(result, {
				expectedFiles: ["index.mjs", "helper.mjs", "index.d.mts", "helper.d.mts"],
			}),
		).toBe(true);

		// Verify directory structure is preserved for DTS files too
		expect(result.files.some((f) => f.path.includes("utils/helper.d.mts"))).toBe(true);
	});

	it("should preserve relative imports to external modules", async () => {
		createProject({
			"src/index.ts": `import { something } from './lib';
export { something };`,
			"src/lib.ts": `export const something = 'lib';`,
		});

		const result = await runBuild({
			entry: ["src/**/*.ts"],
			format: "esm",
			unbundle: true,
			sourceBase: "./src",
		});

		expect(result.success).toBe(true);

		const indexFile = result.files.find((f) => f.path.includes("index.mjs"));
		// The import should remain as a relative path
		expect(indexFile?.content).toContain("./lib");
	});

	it("should work with CJS format", async () => {
		createProject({
			"src/index.ts": `import { helper } from './helper';
export { helper };`,
			"src/helper.ts": "export const helper = () => 'helper';",
		});

		const result = await runBuild({
			entry: ["src/**/*.ts"],
			format: "cjs",
			unbundle: true,
			sourceBase: "./src",
		});

		expect(result.success).toBe(true);
		expect(
			validateBuildFiles(result, {
				expectedFiles: ["index.js", "helper.js"],
			}),
		).toBe(true);
	});
});
