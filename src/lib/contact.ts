// Contact info shared across the site. Edit here.
export const BOOKING_URL = 'https://calendar.app.google/KN2ZqTGAN1oBQuCe8';
export const STUDIO = {
	name: 'All Sacred Tattoo Studio',
	address: '7700 W 44th Ave, Wheat Ridge, CO 80033',
	// The place name shown to visitors. The studio is in Wheat Ridge, 15 minutes from downtown Denver; out-of-town
	// clients know Denver, so that's the name used. The street address above stays exact.
	city: 'Denver, CO'
};
// TRAVEL: guest spots away from the studio, soonest first. One line per trip; delete a line when the trip is over.
// While the list has anything in it, Home gets a Travel section (Travel.svelte) listing them all, and the next trip
// shows in the status box, in the phone menu, under the home headline and on Appointments (How it works).
// Empty list: all of that disappears.
export const TRAVEL: { city: string; dates: string; studio: string }[] = [
	{ city: 'Vienna', dates: 'Jan 29 – Feb 9', studio: 'Monument Tattoo' }
];
export const GUEST = TRAVEL.length ? TRAVEL[0] : null; // the next trip
export const INSTAGRAM = 'b.e.wooten';
export const CONSULTS_OPEN = true; // status box: OPEN / CLOSED

// Email as [user, domain], joined with @ only in the browser on click.
// Keeps it out of this public repo and the rendered HTML. Empty = hidden.
export const EMAIL_PARTS = ['brad', 'wooten.tattoo'];
