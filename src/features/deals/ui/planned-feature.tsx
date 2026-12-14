import type { ReactNode } from "react";

/**
 * Marks the place where a team task's feature will appear. The owner of the
 * task replaces this element with the real UI; see docs/tasks/<task>.md.
 */
export function PlannedFeature({
	task,
	title,
	children,
}: {
	task: string;
	title: string;
	children?: ReactNode;
}) {
	return (
		<div className="planned-feature" role="note">
			<span className="planned-feature-tag">
				<span aria-hidden="true">🚧 </span>In progress · {task}
			</span>
			<strong>{title}</strong>
			{children && <p className="planned-feature-note">{children}</p>}
		</div>
	);
}
