import { useEffect, useState } from 'react';
import { renderTikz, type TikzOptions } from './loader';

export interface UseTikzResult {
	/** The rendered SVG markup, once available. */
	svg: string | undefined;
	error: Error | undefined;
	loading: boolean;
}

/** Render TikZ source to an SVG string. Re-renders when the source or any option changes. */
export function useTikz(source: string, options: TikzOptions = {}): UseTikzResult {
	const [state, setState] = useState<UseTikzResult>({ svg: undefined, error: undefined, loading: true });

	// Options are usually object literals, so compare them by value.
	const key = JSON.stringify([source, options]);

	useEffect(() => {
		let cancelled = false;
		setState((s) => ({ svg: s.svg, error: undefined, loading: true }));
		renderTikz(source, options).then(
			(svg) => !cancelled && setState({ svg, error: undefined, loading: false }),
			(err) =>
				!cancelled &&
				setState({ svg: undefined, error: err instanceof Error ? err : new Error(String(err)), loading: false })
		);
		return () => {
			cancelled = true;
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [key]);

	return state;
}
