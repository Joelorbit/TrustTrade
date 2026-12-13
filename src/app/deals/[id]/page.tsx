import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { AppFooter, AppHeader } from "@/features/app/app-header";
import { getDealDetails } from "@/features/deals/data/queries";
import {
	formatDate,
	formatEtb,
	statusLabels,
} from "@/features/deals/domain/presentation";
import { PlannedFeature } from "@/features/deals/ui/planned-feature";
import { isAdminClaims, requireUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const metadata = { title: "Deal details · TrustTrade" };

const activeStatuses = [
	"awaiting_payment_evidence",
	"payment_review",
	"awaiting_delivery",
	"awaiting_buyer_confirmation",
];
const closedStatuses = ["completed", "cancelled", "expired"];

export default async function DealDetailPage({
	params,
	searchParams,
}: {
	params: Promise<{ id: string }>;
	searchParams: Promise<{ notice?: string; error?: string }>;
}) {
	const [{ id }, query] = await Promise.all([params, searchParams]);
	const { userId, claims } = await requireUser(`/deals/${id}`);
	const details = await getDealDetails(id);
	if (!details) notFound();
	const participant = details.participants.find(
		(item) => item.user_id === userId,
	);
	const isAdmin = isAdminClaims(claims);
	if (!participant && !isAdmin) notFound();
	const counterpart = details.participants.find(
		(item) => item.user_id !== userId,
	);
	const isCreator = participant?.is_creator ?? false;
	const status = details.deal.status;
	const role = participant?.role;
	const email =
		typeof claims.email === "string" ? claims.email : "Signed-in user";

	// Each entry is a step the current user could take at this status.
	// Team tasks replace these placeholders with the real forms.
	const nextSteps: ReactNode[] = [];
	if (status === "awaiting_acceptance" && isCreator) {
		nextSteps.push(
			<PlannedFeature
				key="invite"
				task="TT-05"
				title="Make a new invitation link or revoke it"
			>
				Until then, share the private link you copied when you created the deal.
			</PlannedFeature>,
		);
	}
	if (status === "awaiting_acceptance" && participant && !isCreator) {
		nextSteps.push(
			<p className="muted-copy" key="reviewing">
				This invitation is being reviewed.
			</p>,
		);
	}
	if (status === "awaiting_payment_evidence" && role === "buyer") {
		nextSteps.push(
			<PlannedFeature key="pay" task="TT-06" title="Submit a payment reference">
				The buyer adds a reference note or file for the seller to check.
			</PlannedFeature>,
		);
	}
	if (status === "payment_review" && role === "seller") {
		nextSteps.push(
			<PlannedFeature
				key="review"
				task="TT-06"
				title="Review the buyer's payment reference"
			>
				The seller records whether they received payment. TrustTrade does not
				verify external funds.
			</PlannedFeature>,
		);
	}
	if (status === "awaiting_delivery" && role === "seller") {
		nextSteps.push(
			<PlannedFeature
				key="deliver"
				task="TT-07"
				title="Add delivery proof and mark delivery sent"
			/>,
		);
	}
	if (status === "awaiting_buyer_confirmation" && role === "buyer") {
		nextSteps.push(
			<PlannedFeature
				key="confirm"
				task="TT-07"
				title="Confirm receipt and complete the deal"
			/>,
		);
	}
	if (status === "awaiting_payment_evidence" && participant) {
		nextSteps.push(
			<PlannedFeature
				key="revise"
				task="TT-07"
				title="Propose a change to the terms"
			/>,
		);
	}
	if (activeStatuses.includes(status) && participant) {
		nextSteps.push(
			<PlannedFeature key="dispute" task="TT-08" title="Open a dispute" />,
		);
	}
	if (status === "disputed" && isAdmin) {
		nextSteps.push(
			<PlannedFeature
				key="resolve"
				task="TT-08"
				title="Record the administrator's resolution"
			/>,
		);
	}
	if (status === "disputed" && participant) {
		nextSteps.push(
			<PlannedFeature
				key="dispute-evidence"
				task="TT-08"
				title="Add a note or evidence for the dispute"
			/>,
		);
	}
	if (nextSteps.length === 0) {
		nextSteps.push(
			<p className="muted-copy" key="waiting">
				{closedStatuses.includes(status)
					? "This deal is closed. Its record stays available here."
					: participant
						? "Nothing to do right now. Waiting for the other participant."
						: "Administrator view. No action is needed at this status."}
			</p>,
		);
	}

	return (
		<div className="app-shell">
			<AppHeader email={email} isAdmin={isAdmin} />
			<main className="app-main">
				<Link className="back-link" href="/dashboard">
					← Back to my deals
				</Link>
				{query.notice && (
					<p className="notice notice-success">{noticeText(query.notice)}</p>
				)}
				{query.error && (
					<p className="notice notice-error">
						That action couldn't be completed. Check the deal status and try
						again.
					</p>
				)}
				<section className="deal-detail-heading">
					<div>
						<p className="section-kicker">
							Deal · {details.deal.id.slice(0, 8).toUpperCase()}
						</p>
						<h1>{details.deal.title}</h1>
						<p className="page-intro">
							{participant
								? `You are the ${participant.role}. ${counterpart ? `The other participant is the ${counterpart.role}.` : "Waiting for the invited participant."}`
								: "Administrator review access. This deal is paused while the dispute is reviewed."}
						</p>
					</div>
					<span className={`status-pill status-${status}`}>
						<span className="status-dot" />
						{statusLabels[status]}
					</span>
				</section>

				<div className="deal-detail-grid">
					<div className="detail-main-column">
						<section className="content-panel terms-panel">
							<div className="panel-heading">
								<div>
									<h2>Agreed terms</h2>
									<p>
										Version {details.deal.terms_version} · Changes require both
										people to accept.
									</p>
								</div>
							</div>
							<div className="terms-grid">
								<Term label="Item or service" value={details.deal.title} />
								<Term
									label="Agreed amount"
									value={formatEtb(
										details.deal.amount_minor,
										details.deal.currency,
									)}
								/>
								<Term
									label="Description"
									value={
										details.deal.description || "No additional description"
									}
								/>
								<Term
									label="Delivery or handover"
									value={details.deal.delivery_terms}
								/>
								<Term
									label="Target date"
									value={formatDate(details.deal.deadline_at)}
								/>
							</div>
							{(details.deal.terms_change_pending_version ||
								details.terms.length > 1) && (
								<PlannedFeature
									task="TT-07"
									title="Proposed changes and earlier terms versions"
								>
									{countText(details.terms.length, "terms version")} saved for
									this deal.
								</PlannedFeature>
							)}
						</section>

						<section className="content-panel activity-panel">
							<div className="panel-heading">
								<div>
									<h2>Deal timeline</h2>
									<p>Actions are recorded as they happen.</p>
								</div>
							</div>
							<PlannedFeature task="TT-04" title="Show who did what, and when">
								{countText(details.events.length, "event")} recorded for this
								deal.
							</PlannedFeature>
						</section>

						<section className="content-panel evidence-panel">
							<div className="panel-heading">
								<div>
									<h2>Evidence</h2>
									<p>
										Files are private to deal participants and authorized
										administrators.
									</p>
								</div>
							</div>
							<PlannedFeature task="TT-04" title="List evidence and open files">
								{countText(details.evidence.length, "evidence item")} added.
							</PlannedFeature>
						</section>

						<section className="content-panel ledger-panel">
							<div className="panel-heading">
								<div>
									<h2>Simulated ledger</h2>
									<p>
										Audit entries only. No funds are held, moved, or verified.
									</p>
								</div>
							</div>
							<PlannedFeature
								task="TT-04"
								title="Show simulated ledger entries"
							>
								{countText(details.ledger.length, "simulated entry")} recorded.
							</PlannedFeature>
						</section>

						{details.disputes.length > 0 && (
							<section className="content-panel dispute-panel">
								<div className="panel-heading">
									<div>
										<h2>Dispute history</h2>
										<p>
											Reasons and administrator outcomes stay with the deal
											record.
										</p>
									</div>
								</div>
								<PlannedFeature
									task="TT-08"
									title="Show dispute reasons and outcomes"
								>
									{countText(details.disputes.length, "dispute")} recorded.
								</PlannedFeature>
							</section>
						)}
					</div>

					<aside className="detail-side-column">
						<section className="content-panel next-action-panel">
							<div className="panel-heading">
								<div>
									<h2>Next step</h2>
									<p>Only the right participant can take each action.</p>
								</div>
							</div>
							<div className="planned-feature-stack">{nextSteps}</div>
						</section>

						<section className="content-panel safety-panel">
							<span className="boundary-icon" aria-hidden="true">
								i
							</span>
							<div>
								<strong>Simulation only</strong>
								<p>
									The timeline is an audit record. TrustTrade does not hold,
									transfer, or verify money.
								</p>
							</div>
						</section>
					</aside>
				</div>
			</main>
			<AppFooter />
		</div>
	);
}

function Term({ label, value }: { label: string; value: string }) {
	return (
		<div className="term-cell">
			<span>{label}</span>
			<strong>{value}</strong>
		</div>
	);
}

function countText(count: number, noun: string): string {
	if (count === 1) return `1 ${noun}`;
	const plural = noun.endsWith("y") ? `${noun.slice(0, -1)}ies` : `${noun}s`;
	return `${count} ${plural}`;
}

// Messages for the ?notice= values that deal actions redirect with.
// Team tasks reuse these keys when their actions finish.
function noticeText(notice: string): string {
	const messages: Record<string, string> = {
		accepted:
			"You accepted the terms. The deal is now waiting for a payment reference.",
		"payment-confirmed":
			"Your payment receipt statement was recorded. No funds moved through TrustTrade.",
		"payment-rejected": "The seller requested another payment reference.",
		"delivery-sent":
			"Delivery was marked sent. The buyer can now confirm receipt.",
		completed: "Receipt was recorded and the deal is complete.",
		"dispute-opened": "The deal is paused while the dispute is reviewed.",
		"dispute-resolved": "The resolution was recorded in the deal history.",
		"invitation-revoked": "The invitation was revoked.",
		"terms-proposed":
			"Your proposed terms revision is waiting for the other participant.",
		"terms-response": "Your response to the terms revision was recorded.",
	};
	return messages[notice] ?? "The deal was updated.";
}
