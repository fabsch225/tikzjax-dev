// Copies the TikZJax font stylesheet into this package, so it can be imported as
// `@fabsch225/tikzjax-react/fonts.css` even with strict package managers (pnpm).
import { copyFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
copyFileSync(require.resolve('@fabsch225/tikzjax/fonts.css'), new URL('../dist/fonts.css', import.meta.url));
