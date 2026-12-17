// One 3D scene on screen at a time. A foreground scene (e.g. the Contact skull) holds the background while it's
// visible: Polyspace skips rendering and fades out (html.bg-paused in app.css). Holds are counted, so two
// foreground scenes (e.g. on /system) can't release each other's hold.
import { writable, derived } from 'svelte/store';

const holds = writable(0);
export const bgPaused = derived(holds, (n) => n > 0);

if (typeof document !== 'undefined') {
	bgPaused.subscribe((v) => document.documentElement.classList.toggle('bg-paused', v));
}

/** Pause the background; returns the release function (safe to call twice). */
export function holdBackground() {
	holds.update((n) => n + 1);
	let released = false;
	return () => {
		if (released) return;
		released = true;
		holds.update((n) => n - 1);
	};
}
