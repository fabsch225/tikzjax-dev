# Hi
This Repo unifies the dependencies of tikzjax and obsidian-tikzjax. This is based on previous efforts by
- [Jim Fowler](https://github.com/kisonecat) who wrote the web2js compiler and dvi2html library
- [Glenn Rice](https://github.com/drgrice1) whose forks i used mainly
- [artisticat1](https://github.com/artisticat1) who wrote the original obsidian-plugin wrapper and some fixes

# Development Build
1. run `npm install` and `npm run build` in the dvi2html directory
2. run `npm install` in the tikzjax directory
3. run `npm run dev` in the tikzjax directory and look at `demo.html` and `demo2.html`. For a demonstration of the fonts look at `demo3.html`.

The WASM files `core.dump.gz` and `tex.wasm.gz` are checked into the repo. In case you want to rebuild them, consult the Dockerfile in the web2js directory

# Production Build
Here, everything is packed into one JS and one CSS file. To use the obsidian plugin, copy both files manually to the plugin directory and build there once more.

1. run `npm install` and `npm run build` in the dvi2html directory
2. run `npm install` and `npm run build` in the tikzjax directory
3. run `npm run serve` can be used to preview the production build.

# Breaking Changes
### Obsidian Plugin
The script tag was changed to `type="text/tikz-legacy"`. `type="text/tikz"` expects tex-package and tikz-packages and preamble as special properties of the script tag. I changed this in my obisidian-tikzjax fork already.

# Dark Mode
The web library now follows the page theme like the Obsidian plugin: black becomes `var(--tikzjax-foreground, currentColor)` and white becomes `var(--tikzjax-background, Canvas)`. See "Dark Mode" in `tikzjax/README.md`, and `tikzjax/public/dark.html` for a demo.

# React
`tikzjax-react` contains `@fabsch225/tikzjax-react`, a `<TikZ>` component and `useTikz` hook built on the `TikzJax.render` API. See `tikzjax-react/README.md`.

# Publishing (GitHub Packages)
Both packages are published to `https://npm.pkg.github.com`. You need a token with `write:packages` (`gh auth refresh -h github.com -s write:packages`).

1. Build dvi2html (see above), then in `tikzjax`: bump the version, `npm publish` (runs the build first).
2. In `tikzjax-react`: bump the version (and the `@fabsch225/tikzjax` range if needed), `npm install`, `npm publish`.

To authenticate, put `//npm.pkg.github.com/:_authToken=${GITHUB_TOKEN}` in `~/.npmrc` and run `GITHUB_TOKEN=$(gh auth token) npm publish`.
