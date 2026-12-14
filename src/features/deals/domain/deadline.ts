// TT-07 works in this file. See docs/tasks/TT-07.md.
// The deal page shows this label next to the target date, for example
// "18 Dec 2026 · Due in 3 days". Until TT-07 is done it returns null, so only
// the date shows.

export function deadlineLabel(
	deadline: string | null,
	now: Date = new Date(),
): string | null {
	if (!deadline || !now) return null;
	return null;
}
