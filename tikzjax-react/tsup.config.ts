import { defineConfig } from 'tsup';

export default defineConfig({
	entry: ['src/index.ts'],
	format: ['esm', 'cjs'],
	dts: true,
	clean: true,
	external: ['react', '@fabsch225/tikzjax'],
	banner: { js: "'use client';" }
});
