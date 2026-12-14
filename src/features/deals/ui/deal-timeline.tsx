import type { DealDetails } from "@/features/deals/data/queries";
import { eventLabel } from "@/features/deals/domain/presentation";

// TT-04 works in this file. See docs/tasks/TT-04.md.

export function DealTimeline({
	events,
	currentUserId,
}: {
	events: DealDetails["events"];
	currentUserId: string;
}) {
	if (events.length === 0) {
		return <p className="muted-copy">No activity has been recorded yet.</p>;
	}
	return (
		<ol className="activity-list">
			{events.map((event) => (
				<li key={event.id}>
					<span className="activity-dot" />
					<div>
						<strong>{eventLabel(event.event_type)}</strong>
						<small>
							{event.actor_id === currentUserId
								? "You"
								: "Participant or administrator"}{" "}
							·{" "}
							{new Intl.DateTimeFormat("en-ET", {
								dateStyle: "medium",
								timeStyle: "short",
								timeZone: "Africa/Addis_Ababa",
							}).format(new Date(event.created_at))}
						</small>
					</div>
				</li>
			))}
		</ol>
	);
}
