import type { TikzJaxApi } from '@fabsch225/tikzjax';
export type { TikzJaxApi };

export interface TikzOptions {
	/** TeX packages to load, e.g. `{ "tikz-cd": "", amssymb: "" }` or `["tikz-cd", "amssymb"]`. */
	texPackages?: Record<string, string> | string[];
	/** TikZ libraries to load, e.g. `["arrows.meta", "calc"]`. */
	tikzLibraries?: string[] | string;
	/** Extra TeX added to the preamble. */
	preamble?: string;
	/** Accessible title for the generated SVG. */
	ariaLabel?: string;
	/**
	 * Make black and white follow the page theme (dark mode). Black becomes
	 * `var(--tikzjax-foreground, currentColor)` and white becomes `var(--tikzjax-background, Canvas)`.
	 * Defaults to `true`.
	 */
	themeColors?: boolean;
	/** Don't read or write the IndexedDB cache for this diagram. */
	disableCache?: boolean;
	/** Print the TeX log to the browser console. */
	showConsole?: boolean;
	/** Treat the source as a complete LaTeX document (`\documentclass ... \end{document}`). */
	legacy?: boolean;
}

type Loader = () => Promise<unknown>;

let customLoader: Loader | undefined;
let loading: Promise<TikzJaxApi> | undefined;

const getGlobal = (): TikzJaxApi | undefined => {
	// Older TikZJax versions set `window.TikzJax = true` and have no API.
	const t: unknown = typeof window !== 'undefined' ? window.TikzJax : undefined;
	return t && typeof t === 'object' && typeof (t as TikzJaxApi).render === 'function' ? (t as TikzJaxApi) : undefined;
};

const loadScript = (src: string) =>
	new Promise<void>((resolve, reject) => {
		const script = document.createElement('script');
		script.src = src;
		script.async = true;
		script.onload = () => resolve();
		script.onerror = () => reject(new Error(`Failed to load TikZJax from ${src}`));
		document.head.appendChild(script);
	});

/**
 * Change how the TikZJax engine is loaded. By default it is lazily imported from the `@fabsch225/tikzjax`
 * package (≈10 MB, split into its own chunk by most bundlers). Pass a URL to load it from a `<script>` instead,
 * or a function that loads it some other way. Call this before the first diagram renders.
 */
export const setTikzJaxLoader = (loader: string | Loader) => {
	customLoader = typeof loader === 'string' ? () => loadScript(loader) : loader;
	loading = undefined;
};

/** Load the TikZJax engine (only once) and resolve with its API. Browser only. */
export const loadTikzJax = (): Promise<TikzJaxApi> => {
	if (typeof window === 'undefined') return Promise.reject(new Error('TikZJax can only run in the browser.'));
	const existing = getGlobal();
	if (existing) return Promise.resolve(existing);
	if (!loading) {
		const load = customLoader ?? (() => import('@fabsch225/tikzjax'));
		loading = load().then(() => {
			const api = getGlobal();
			if (!api) throw new Error('TikZJax loaded, but window.TikzJax.render is missing (TikZJax >= 1.1 is required).');
			return api;
		});
		loading.catch(() => {
			loading = undefined;
		});
	}
	return loading;
};

/** Render TikZ source to an SVG string. */
export const renderTikz = async (source: string, options: TikzOptions = {}): Promise<string> => {
	const api = await loadTikzJax();
	const { preamble, ...rest } = options;
	return api.render(source, { ...rest, addToPreamble: preamble });
};

/** Clear the IndexedDB cache of rendered diagrams. */
export const clearTikzCache = async () => (await loadTikzJax()).clearCache();

/**
 * Tagged template for TikZ source that keeps backslashes intact:
 * `` tikz`\begin{tikzpicture} \draw (0,0) -- (1,1); \end{tikzpicture}` ``
 */
export const tikz = (strings: TemplateStringsArray, ...values: unknown[]) => String.raw({ raw: strings.raw }, ...values);
