import adapter from '@sveltejs/adapter-static';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** @type {import('@sveltejs/kit').Config} */
const config = {
	preprocess: vitePreprocess(),

	kit: {
		// A static site: `npm run build` writes plain files to build/, which any static host serves as they are.
		// Every page is prerendered (src/routes/+layout.ts). strict: false lets the one route that can't be, the
		// dev-only skull-lab endpoint (src/routes/api/skull-lab), stay out of the build instead of failing it.
		// fallback: the page the host serves for an address that doesn't exist (the site's frame with "Not found").
		adapter: adapter({ strict: false, fallback: '404.html' })
	}
};

export default config;
