import { randomBytes, randomUUID } from "node:crypto";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AppFooter, AppHeader } from "@/features/app/app-header";
import { getDealDetails } from "@/features/deals/data/queries";
import {
	eventLabel,
	formatDate,
	formatEtb,
	statusLabels,
} from "@/features/deals/domain/presentation";
import {
	confirmDeliveryAction,
	markDeliverySentAction,
	openDisputeAction,
	proposeTermsRevisionAction,
	resolveDisputeAction,
	respondToTermsRevisionAction,
	reviewPaymentAction,
	revokeInvitationAction,
} from "@/features/deals/server/actions";
import { EvidenceForm } from "@/features/deals/ui/evidence-form";
import { IdempotencyField } from "@/features/deals/ui/idempotency-field";
import { InvitationLinkForm } from "@/features/deals/ui/invitation-link-form";
import { isAdminClaims, requireUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const metadata = { title: "Deal details · TrustTrade" };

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
	const pendingTerms = details.deal.terms_change_pending_version
		? details.terms.find(
				(item) => item.version === details.deal.terms_change_pending_version,
			)
		: null;
	const nonCurrentTerms = details.terms.filter(
		(item) =>
			item.version !== details.deal.terms_version &&
			item.version !== details.deal.terms_change_pending_version,
	);
	const hasSubmittedDelivery = details.evidence.some(
		(item) => item.evidence_type === "delivery" && item.submitted_by === userId,
	);
	const paymentEvidence = details.evidence.filter(
		(item) => item.evidence_type === "payment",
	);
	const email =
		typeof claims.email === "string" ? claims.email : "Signed-in user";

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
					<span className={`status-pill status-${details.deal.status}`}>
						<span className="status-dot" />
						{statusLabels[details.deal.status]}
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
							{details.deal.terms_change_pending_version && pendingTerms && (
								<div className="revision-box">
									<h3>
										Proposed terms · version{" "}
										{details.deal.terms_change_pending_version}
									</h3>
									<p>
										The deal pauses until both participants accept or decline
										this version.
									</p>
									<PendingTerms terms={pendingTerms.terms} />
									{pendingTerms.created_by !== userId && (
										<form
											action={respondToTermsRevisionAction}
											className="inline-actions"
										>
											<input type="hidden" name="dealId" value={id} />
											<IdempotencyField />
											<button
												type="submit"
												className="button button-primary button-small"
												name="accept"
												value="true"
											>
												Accept revision
											</button>
											<button
												type="submit"
												className="button button-secondary button-small"
												name="accept"
												value="false"
											>
												Decline revision
											</button>
										</form>
									)}
								</div>
							)}
							{nonCurrentTerms.length > 0 && (
								<details className="terms-history">
									<summary>
										View previous terms versions ({nonCurrentTerms.length})
									</summary>
									<ol>
										{nonCurrentTerms.map((item) => (
											<li key={item.id}>
												<h3>
													Version {item.version} ·{" "}
													{item.version < details.deal.terms_version
														? "Accepted, then superseded"
														: "Not accepted"}
												</h3>
												<PendingTerms terms={item.terms} />
											</li>
										))}
									</ol>
								</details>
							)}
						</section>

						<section className="content-panel activity-panel">
							<div className="panel-heading">
								<div>
									<h2>Deal timeline</h2>
									<p>Actions are recorded as they happen.</p>
								</div>
							</div>
							{details.events.length === 0 ? (
								<p className="muted-copy">No activity has been recorded yet.</p>
							) : (
								<ol className="activity-list">
									{details.events.map((event) => (
										<li key={event.id}>
											<span className="activity-dot" />
											<div>
												<strong>{eventLabel(event.event_type)}</strong>
												<small>
													{event.actor_id === userId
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
							)}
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
							{details.evidence.length === 0 ? (
								<p className="muted-copy">No evidence has been added.</p>
							) : (
								<ul className="evidence-list">
									{details.evidence.map((item) => (
										<li key={item.id}>
											<div>
												<strong>
													{item.evidence_type === "payment"
														? "Payment reference"
														: item.evidence_type === "delivery"
															? "Delivery proof"
															: "Dispute evidence"}
												</strong>
												<small>
													{item.note || "File attached"} ·{" "}
													{formatDate(item.created_at)}
												</small>
											</div>
											{item.signedUrl && (
												<a
													className="text-link"
													href={item.signedUrl}
													target="_blank"
													rel="noreferrer"
												>
													View file
												</a>
											)}
										</li>
									))}
								</ul>
							)}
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
							{details.ledger.length === 0 ? (
								<p className="muted-copy">No simulated ledger entries yet.</p>
							) : (
								<ul className="evidence-list">
									{details.ledger.map((entry) => (
										<li key={entry.id}>
											<div>
												<strong>{ledgerLabel(entry.entry_type)}</strong>
												<small>{formatDate(entry.created_at)}</small>
											</div>
											<strong>
												{formatEtb(entry.amount_minor, entry.currency)}
											</strong>
										</li>
									))}
								</ul>
							)}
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
								<div className="dispute-history-list">
									{details.disputes.map((dispute) => (
										<article className="dispute-record" key={dispute.id}>
											<div className="panel-heading">
												<div>
													<h3>Opened {formatDate(dispute.opened_at)}</h3>
													<p>
														{dispute.status === "open"
															? "Waiting for an administrator"
															: `Resolved by an administrator · ${formatDate(dispute.resolved_at)}`}
													</p>
												</div>
												<span
													className={`status-pill status-${dispute.status === "open" ? "disputed" : "completed"}`}
												>
													{dispute.status === "open" ? "Open" : "Resolved"}
												</span>
											</div>
											<p>
												<strong>Reason:</strong> {dispute.reason}
											</p>
											{dispute.resolution && (
												<div className="resolution-note">
													<strong>Outcome:</strong>{" "}
													{resolutionLabel(dispute.resolution_outcome)}
													<br />
													<strong>Administrator note:</strong>{" "}
													{dispute.resolution}
												</div>
											)}
										</article>
									))}
								</div>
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
							{details.deal.status === "awaiting_acceptance" && isCreator && (
								<div className="action-block">
									<p>
										Waiting for the invited person to review these terms. If you
										lost the link, create a fresh one; that disables the
										previous link.
									</p>
									<InvitationLinkForm
										dealId={id}
										idempotencyKey={randomUUID()}
										inviteToken={randomBytes(32).toString("base64url")}
									/>
									<form action={revokeInvitationAction} className="top-gap">
										<input type="hidden" name="dealId" value={id} />
										<IdempotencyField />
										<button
											className="button button-secondary button-small"
											type="submit"
										>
											Revoke invitation
										</button>
									</form>
								</div>
							)}
							{details.deal.status === "awaiting_payment_evidence" &&
								participant?.role === "buyer" && (
									<EvidenceForm
										dealId={id}
										evidenceType="payment"
										label="Payment reference or note"
										idempotencyKey={randomUUID()}
										paymentSubmitKey={randomUUID()}
									/>
								)}
							{details.deal.status === "payment_review" &&
								participant?.role === "seller" && (
									<div className="action-block">
										<p>
											Review the buyer's latest reference and record whether you
											received payment. This is your statement; TrustTrade does
											not verify external funds.
										</p>
										{paymentEvidence
											.filter(
												(item) =>
													item.id === details.deal.pending_payment_evidence_id,
											)
											.map((item) => (
												<form
													action={reviewPaymentAction}
													className="review-row"
													key={item.id}
												>
													<input type="hidden" name="dealId" value={id} />
													<input
														type="hidden"
														name="evidenceId"
														value={item.id}
													/>
													<IdempotencyField />
													<span>{item.note || "File submitted"}</span>
													<button
														type="submit"
														className="button button-primary button-small"
														name="received"
														value="true"
													>
														I received it
													</button>
													<button
														type="submit"
														className="button button-secondary button-small"
														name="received"
														value="false"
													>
														Ask for another reference
													</button>
												</form>
											))}
									</div>
								)}
							{details.deal.status === "awaiting_delivery" &&
								participant?.role === "seller" && (
									<div className="action-block">
										<EvidenceForm
											dealId={id}
											evidenceType="delivery"
											label="Delivery note or handover proof"
											idempotencyKey={randomUUID()}
										/>
										{hasSubmittedDelivery && (
											<form action={markDeliverySentAction} className="top-gap">
												<input type="hidden" name="dealId" value={id} />
												<IdempotencyField />
												<button
													className="button button-primary button-small"
													type="submit"
												>
													Mark delivery sent
												</button>
											</form>
										)}
									</div>
								)}
							{details.deal.status === "awaiting_buyer_confirmation" &&
								participant?.role === "buyer" && (
									<div className="action-block">
										<p>
											Confirm only after you have received the item or service.
										</p>
										<form action={confirmDeliveryAction}>
											<input type="hidden" name="dealId" value={id} />
											<IdempotencyField />
											<button
												className="button button-primary button-small"
												type="submit"
											>
												Confirm receipt and complete
											</button>
										</form>
									</div>
								)}
							{details.deal.status === "disputed" && isAdmin && (
								<AdminResolutionForm dealId={id} />
							)}
							{details.deal.status === "disputed" && participant && (
								<EvidenceForm
									dealId={id}
									evidenceType="dispute"
									label="Add a note or evidence for the dispute"
									idempotencyKey={randomUUID()}
								/>
							)}
							{participant &&
								[
									"awaiting_payment_evidence",
									"payment_review",
									"awaiting_delivery",
									"awaiting_buyer_confirmation",
								].includes(details.deal.status) && (
									<details className="secondary-action">
										<summary>Open a dispute</summary>
										<form
											action={openDisputeAction}
											className="form-stack top-gap"
										>
											<input type="hidden" name="dealId" value={id} />
											<IdempotencyField />
											<label className="field-label">
												What went wrong?
												<textarea
													name="reason"
													maxLength={3000}
													rows={4}
													required
												/>
											</label>
											<button
												className="button button-secondary button-small"
												type="submit"
											>
												Submit dispute
											</button>
										</form>
									</details>
								)}
							{!isCreator && details.deal.status === "awaiting_acceptance" && (
								<p className="muted-copy">This invitation is being reviewed.</p>
							)}
							{details.deal.status === "awaiting_payment_evidence" &&
								participant && (
									<details className="secondary-action">
										<summary>Propose a change to the terms</summary>
										<p className="form-hint">
											Terms can be revised before payment evidence is submitted.
											Both participants must accept the update.
										</p>
										<form
											action={proposeTermsRevisionAction}
											className="form-stack top-gap"
										>
											<input type="hidden" name="dealId" value={id} />
											<IdempotencyField />
											<label className="field-label">
												New title
												<input
													name="title"
													maxLength={160}
													defaultValue={details.deal.title}
													required
												/>
											</label>
											<label className="field-label">
												New amount (ETB)
												<input
													name="amount"
													type="number"
													min="0.01"
													step="0.01"
													defaultValue={(
														details.deal.amount_minor / 100
													).toFixed(2)}
													required
												/>
											</label>
											<label className="field-label">
												New description
												<textarea
													name="description"
													maxLength={5000}
													defaultValue={details.deal.description}
													rows={2}
												/>
											</label>
											<label className="field-label">
												New delivery plan
												<textarea
													name="deliveryTerms"
													maxLength={2000}
													defaultValue={details.deal.delivery_terms}
													rows={2}
													required
												/>
											</label>
											<label className="field-label">
												New target date
												<input
													name="deadline"
													type="date"
													defaultValue={details.deal.deadline_at?.slice(0, 10)}
												/>
											</label>
											<button
												className="button button-secondary button-small"
												type="submit"
											>
												Propose revised terms
											</button>
										</form>
									</details>
								)}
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

function PendingTerms({ terms }: { terms: unknown }) {
	const title = jsonString(terms, "title") ?? "—";
	const amountMinor = jsonNumber(terms, "amount_minor");
	const currency = jsonString(terms, "currency") ?? "ETB";
	return (
		<div className="terms-grid proposed-terms-grid">
			<Term label="Item or service" value={title} />
			<Term
				label="Agreed amount"
				value={amountMinor === null ? "—" : formatEtb(amountMinor, currency)}
			/>
			<Term
				label="Description"
				value={jsonString(terms, "description") || "No additional description"}
			/>
			<Term
				label="Delivery or handover"
				value={jsonString(terms, "delivery_terms") ?? "—"}
			/>
			<Term
				label="Target date"
				value={formatDate(jsonString(terms, "deadline_at"))}
			/>
		</div>
	);
}

function jsonString(value: unknown, key: string): string | null {
	if (typeof value !== "object" || value === null || !(key in value))
		return null;
	const item = (value as Record<string, unknown>)[key];
	return typeof item === "string" ? item : null;
}

function jsonNumber(value: unknown, key: string): number | null {
	if (typeof value !== "object" || value === null || !(key in value))
		return null;
	const item = (value as Record<string, unknown>)[key];
	return typeof item === "number" ? item : null;
}

function ledgerLabel(entryType: string): string {
	if (entryType === "seller_receipt_confirmed_simulation")
		return "Seller receipt statement · simulated";
	if (entryType === "deal_completed_simulation")
		return "Deal completion · simulated";
	if (entryType === "admin_completed_dispute_simulation")
		return "Administrator completion · simulated";
	return entryType.replaceAll("_", " ");
}

function resolutionLabel(outcome: string | null): string {
	if (outcome === "complete") return "Complete the deal";
	if (outcome === "cancel") return "Cancel the deal";
	if (outcome === "resume_delivery") return "Resume the paused step";
	return "Recorded outcome";
}

function AdminResolutionForm({ dealId }: { dealId: string }) {
	return (
		<form action={resolveDisputeAction} className="form-stack top-gap">
			<input type="hidden" name="dealId" value={dealId} />
			<IdempotencyField />
			<label className="field-label">
				Outcome
				<select name="outcome" defaultValue="resume_delivery">
					<option value="resume_delivery">Resume previous step</option>
					<option value="complete">Complete deal</option>
					<option value="cancel">Cancel deal</option>
				</select>
			</label>
			<label className="field-label">
				Resolution note
				<textarea name="resolution" maxLength={3000} rows={3} required />
			</label>
			<button className="button button-primary button-small" type="submit">
				Record resolution
			</button>
		</form>
	);
}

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
