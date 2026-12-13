// @ts-check
import { defineConfig } from 'astro/config';

// Static build. Live URLs use a trailing slash (`/see` → `/see/`).
// https://astro.build/config
export default defineConfig({
  site: 'https://thecultureexplorer.com',
  // Live HTML links omit the slash (`/see`) and the host redirects to `/see/`.
  // `ignore` serves both, so those links work in `astro preview` as well as on the host.
  trailingSlash: 'ignore',
  compressHTML: false,
  build: {
    format: 'directory',
  },
});
