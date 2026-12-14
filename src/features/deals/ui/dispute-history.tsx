import type { DealDetails } from "@/features/deals/data/queries";
import { PlannedFeature } from "@/features/deals/ui/planned-feature";

// TT-08 works in this file. See docs/tasks/TT-08.md.

export function DisputeHistory({
	disputes,
}: {
	disputes: DealDetails["disputes"];
}) {
	// TT-08: replace this box with one record per dispute.
	return (
		<PlannedFeature task="TT-08" title="Show each dispute and its outcome">
			{disputes.length} dispute record(s) to show here.
		</PlannedFeature>
	);
}
