// Shared with Dissolve.svelte: true while the mobile menu is open (Header.svelte sets it). The page is then held in
// its character state behind the menu.
import { writable } from 'svelte/store';

export const menuHeld = writable(false);
