// The 3D scenes' shared settings.
// The background (Polyspace) runs behind a foreground scene (the Contact skull): both show at once.
// A foreground scene can still ask to hold the background while it's visible (SkullHalftone's pauseBackground, off
// by default): Polyspace then skips rendering and fades out (html.bg-paused in app.css). Holds are counted, so two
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

/** The pixel ratio a 3D canvas of w × h CSS px should render at. A mouse-driven screen gets its own ratio (up to
    `cap`). A touch device (phone, tablet) gets at most ~3 megapixels: its GPU is a mobile one, and a 12.9" tablet
    at its full 2× would draw 5.6 megapixels through every effects pass. */
export const pixelRatio = (w: number, h: number, cap = Infinity) => {
	const dpr = Math.min(devicePixelRatio, cap);
	return matchMedia('(pointer: coarse)').matches ? Math.min(dpr, Math.sqrt(3e6 / (w * h))) : dpr;
};
