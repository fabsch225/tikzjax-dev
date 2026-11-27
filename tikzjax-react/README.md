# @fabsch225/tikzjax-react

React components for rendering TikZ in the browser with [TikZJax](https://github.com/fabsch225/tikzjax). TeX runs in
a WebAssembly worker, results are cached in IndexedDB, and diagrams follow your light/dark theme.

## Install

The packages are published to GitHub Packages. Add this to your project's `.npmrc` (GitHub Packages needs a token with
`read:packages`, even for public packages):

```ini
@fabsch225:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${GITHUB_TOKEN}
```

```sh
npm install @fabsch225/tikzjax-react
```

## Usage

```tsx
import { TikZ, tikz } from '@fabsch225/tikzjax-react';
import '@fabsch225/tikzjax-react/fonts.css'; // TeX fonts, import once

export function Diagram({ n }: { n: number }) {
    return (
        <>
            <TikZ texPackages={['tikz-cd', 'amssymb']}>{tikz`
                \begin{tikzcd}
                A \arrow[r, "f"] \arrow[d] & B \arrow[d, "g"] \\
                C \arrow[r] & D
                \end{tikzcd}
            `}</TikZ>

            <TikZ tikzLibraries={['calc']} ariaLabel={`${n} points on a circle`}>{tikz`
                \begin{tikzpicture}
                \foreach \i in {1,...,${n}} \fill[blue!60] (\i*360/${n}:1) circle (2pt);
                \draw (0,0) circle (1);
                \end{tikzpicture}
            `}</TikZ>
        </>
    );
}
```

Write TikZ with the `tikz` tag (or `String.raw`): in a normal template literal, `\b` in `\begin` is a backspace.

The TeX engine (about 10 MB) is loaded with a dynamic `import()` the first time a diagram renders, so bundlers put it in
a separate chunk. The component only renders on the client; during server-side rendering it outputs the loading
placeholder, so it works with Next.js and other SSR frameworks.

### Props

| Prop | Type | |
| --- | --- | --- |
| `children` / `source` | `string` | TikZ code |
| `texPackages` | `string[] \| Record<string, string>` | e.g. `["tikz-cd"]` or `{ pgfplots: "" }` (value = package options) |
| `tikzLibraries` | `string[] \| string` | e.g. `["arrows.meta", "calc"]` |
| `preamble` | `string` | extra TeX for the preamble, e.g. `\pgfplotsset{compat=1.16}` |
| `ariaLabel` | `string` | accessible title |
| `themeColors` | `boolean` | follow the page theme (default `true`) |
| `foreground` / `background` | `string` | colors that replace black / white for this diagram |
| `fallback` | `ReactNode` | shown while TeX runs (default: spinner, `null` for nothing) |
| `errorFallback` | `ReactNode \| (error) => ReactNode` | shown if compilation fails |
| `onRender` / `onError` | callbacks | called with the `<svg>` element / the error |
| `disableCache`, `showConsole`, `legacy` | `boolean` | skip IndexedDB, print the TeX log, source is a whole document |
| `className`, `style` | | applied to the wrapping `<div class="tikzjax">` |

## Dark mode

Black becomes `var(--tikzjax-foreground, currentColor)` and white becomes `var(--tikzjax-background, Canvas)`, the
same approach as the Obsidian plugin. Diagrams therefore use your text color automatically. Set the background so that
`fill=white` label backgrounds match your page:

```css
[data-theme='dark'] {
    --tikzjax-background: #1e1e1e;
}
```

Switching themes is instant, since only CSS variables change. Use `themeColors={false}` to keep the original colors.

## Hook and functions

```tsx
import { useTikz, renderTikz, clearTikzCache, setTikzJaxLoader } from '@fabsch225/tikzjax-react';

const { svg, error, loading } = useTikz(source, { texPackages: ['tikz-cd'] });
const svgString = await renderTikz(source, { tikzLibraries: ['calc'] });
await clearTikzCache();

// Load the engine from a URL instead of bundling it (call before the first render):
setTikzJaxLoader('https://example.com/tikzjax/tikzjax.js');
```

## License

GPL-3.0-or-later, like TikZJax.
