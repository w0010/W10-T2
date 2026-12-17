// $lib/theme.ts
import { readable } from 'svelte/store';

// ponytail: dark only since v11. Store kept so Polyspace.svelte reads it unchanged.
export const polyspaceColors = {
	dark: {
		background: '#0b0d0d', // v11 --bg
		foreground: '#8fe3d0' // v11 --accent: wireframe lines and the fog glow
	}
};

export const theme = readable<keyof typeof polyspaceColors>('dark');
