import type { DealDetails } from "@/features/deals/data/queries";
import { PlannedFeature } from "@/features/deals/ui/planned-feature";

// TT-07 works in this file. See docs/tasks/TT-07.md.

export function TermsHistory({
	terms,
	currentVersion,
	pendingVersion,
}: {
	terms: DealDetails["terms"];
	currentVersion: number;
	pendingVersion: number | null;
}) {
	const olderVersions = terms.filter(
		(item) =>
			item.version !== currentVersion && item.version !== pendingVersion,
	);
	if (olderVersions.length === 0) return null;

	// TT-07: replace this box with the list of older versions.
	return (
		<PlannedFeature task="TT-07" title="Previous terms versions">
			{olderVersions.length} older version(s) to list here.
		</PlannedFeature>
	);
}
