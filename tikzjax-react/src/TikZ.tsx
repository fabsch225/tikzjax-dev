import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import type { TikzOptions } from './loader';
import { useTikz } from './useTikz';

export interface TikZProps extends TikzOptions {
	/** TikZ source. Use `{String.raw`...`}` or the `tikz` tag so backslashes survive. */
	children?: string | string[];
	/** TikZ source (alternative to children). */
	source?: string;
	className?: string;
	style?: CSSProperties;
	/** Color used for black lines and text. Defaults to the surrounding text color. */
	foreground?: string;
	/** Color used for white fills (e.g. label backgrounds). Defaults to the system canvas color. */
	background?: string;
	/** Shown while TeX is running. Defaults to a spinner. Pass `null` to show nothing. */
	fallback?: ReactNode;
	/** Shown if rendering fails. */
	errorFallback?: ReactNode | ((error: Error) => ReactNode);
	/** Called with the inserted <svg> element after each render. */
	onRender?: (svg: SVGSVGElement) => void;
	onError?: (error: Error) => void;
	/** Width/height of the default spinner in pt. */
	loaderSize?: number;
}

const Spinner = ({ size }: { size: number }) => (
	<svg
		className="tikzjax-loader"
		width={`${size}pt`}
		height={`${size}pt`}
		viewBox={`0 0 ${size} ${size}`}
		role="progressbar"
		aria-label="Rendering TikZ diagram"
	>
		<rect width={size} height={size} rx={5} style={{ fill: 'var(--tikzjax-foreground, currentColor)' }} fillOpacity={0.1} />
		<circle
			cx={size / 2}
			cy={size / 2}
			r={15}
			fill="none"
			strokeWidth={3}
			strokeOpacity={0.2}
			style={{ stroke: 'var(--tikzjax-foreground, currentColor)' }}
		/>
		<circle cx={size / 2} cy={size / 2} r={15} stroke="#3498db" fill="none" strokeWidth={3} strokeLinecap="round">
			<animate attributeName="stroke-dasharray" dur="2s" values="56.5 37.7;1 93.2;56.5 37.7" keyTimes="0;0.5;1" repeatCount="indefinite" />
			<animate attributeName="stroke-dashoffset" dur="2s" from="0" to="188.5" repeatCount="indefinite" />
		</circle>
	</svg>
);

/**
 * Renders TikZ code to an inline SVG.
 *
 * ```tsx
 * <TikZ texPackages={["tikz-cd"]}>{String.raw`
 *   \begin{tikzcd} A \arrow[r] & B \end{tikzcd}
 * `}</TikZ>
 * ```
 */
export function TikZ({
	children,
	source,
	className,
	style,
	foreground,
	background,
	fallback,
	errorFallback,
	onRender,
	onError,
	loaderSize = 75,
	...options
}: TikZProps) {
	const code = source ?? (Array.isArray(children) ? children.join('') : (children ?? ''));
	const { svg, error, loading } = useTikz(code, options);
	const ref = useRef<HTMLDivElement>(null);

	const callbacks = useRef({ onRender, onError });
	callbacks.current = { onRender, onError };

	useEffect(() => {
		const el = ref.current?.querySelector('svg');
		if (svg && el) callbacks.current.onRender?.(el as SVGSVGElement);
	}, [svg]);

	useEffect(() => {
		if (error) callbacks.current.onError?.(error);
	}, [error]);

	const themeVars = {
		...(foreground ? { '--tikzjax-foreground': foreground } : {}),
		...(background ? { '--tikzjax-background': background } : {})
	} as CSSProperties;
	const mergedStyle = { display: 'inline-block', lineHeight: 0, ...themeVars, ...style };
	const classes = ['tikzjax', className].filter(Boolean).join(' ');

	if (error && !svg) {
		return (
			<div className={classes} style={mergedStyle} data-tikzjax-error="">
				{typeof errorFallback === 'function'
					? errorFallback(error)
					: (errorFallback ?? <span style={{ color: 'crimson', lineHeight: 1.4 }}>TikZ error: {error.message}</span>)}
			</div>
		);
	}

	if (!svg) {
		return (
			<div className={classes} style={mergedStyle} aria-busy={loading}>
				{fallback === undefined ? <Spinner size={loaderSize} /> : fallback}
			</div>
		);
	}

	return <div ref={ref} className={classes} style={mergedStyle} dangerouslySetInnerHTML={{ __html: svg }} />;
}

/** Alias of {@link TikZ}. */
export const Tikz = TikZ;
