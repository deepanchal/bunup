import type { BunPlugin } from "bun";

/**
 * Plugin that marks all relative imports as external
 * to prevent bundling source files together in unbundle mode.
 */
export function unbundlePlugin(): BunPlugin {
	return {
		name: "bunup:unbundle",
		setup(build) {
			// Mark all relative imports as external so each file is transpiled independently
			build.onResolve({ filter: /^\./ }, (args) => {
				return {
					path: args.path,
					external: true,
				};
			});
		},
	};
}
