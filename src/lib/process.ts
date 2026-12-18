// The process, in one place. Every page that names the steps reads them from here.
//   STEPS       the steps with their text: Appointments' "What to expect". Wording is Brad's, cut down from his
//               Workflow step texts. Brad went over all of it (Dec 2026). The steps describe roughly
//               what happens, not a contract.
//   STEPS_LINE  the one-line summary under text boxes (Home, About, Appointments). A step marked inLine: false
//               would be left out of it (none is now).
//   Dec 2026: Silhouette was folded into Fit (its text compressed to Fit's second sentence, Brad's words), and
//   Develop was dropped. Both are still in the parked Workflow draft (routes/workflow/Draft.svelte).
export const STEPS: { name: string; text: string; inLine?: false }[] = [
	{ name: 'Consult', text: "Whether you know exactly what you want, or don't have a clue, we begin with a simple phone call. In it, we'll discuss what's on your mind, no commitment necessary." },
	{ name: 'Fit', text: 'Everything is drawn for one body: over photos of the area, freehand on the skin, or, for large wraparound work, on a 3D scan of you. Raw compositions come first: simple shapes to establish flow and explore different directions.' },
	{ name: 'Draft', text: 'After selecting a flow, the sketch is brought to life with some precision edges, pattern sampling, and value painting. Here is where the genre of tattoo comes into play: cyberpunk parts, optical effects, ornamental motifs, any of which could be applied to the flow composition.' },
	{ name: 'Stencil & Tattoo', text: 'The stencil is tested on the skin for fit before we begin, and adjusted by hand where the body asks for it. Arguably the hardest part of the job. Then we tattoo.' }
];

export const STEPS_LINE = STEPS.filter((s) => s.inLine !== false).map((s) => s.name).join(' · ').toUpperCase();
