import type { DealStatus } from "@/features/deals/domain/deal-lifecycle";

export const statusLabels: Record<DealStatus, string> = {
	draft: "Draft",
	awaiting_acceptance: "Awaiting acceptance",
	awaiting_payment_evidence: "Awaiting payment reference",
	payment_review: "Seller reviewing payment",
	awaiting_delivery: "Awaiting delivery",
	awaiting_buyer_confirmation: "Awaiting buyer confirmation",
	disputed: "Disputed",
	completed: "Completed",
	cancelled: "Cancelled",
	expired: "Invitation expired",
};

export function formatEtb(amountMinor: number, currency = "ETB"): string {
	return new Intl.NumberFormat("en-ET", {
		style: "currency",
		currency,
		maximumFractionDigits: 2,
	}).format(amountMinor / 100);
}

export function formatDate(value: string | null): string {
	if (!value) return "No deadline set";
	return new Intl.DateTimeFormat("en-ET", {
		dateStyle: "medium",
		timeZone: "Africa/Addis_Ababa",
	}).format(new Date(value));
}

export function eventLabel(eventType: string): string {
	const labels: Record<string, string> = {
		deal_created: "Deal terms created and invitation shared",
		terms_accepted: "Invitation accepted and terms agreed",
		invitation_declined: "Invitation declined",
		invitation_revoked: "Invitation revoked by creator",
		invitation_reissued: "Creator refreshed the private invitation link",
		invitation_expired: "Invitation expired",
		evidence_added: "Evidence added to the deal",
		payment_evidence_submitted: "Buyer submitted payment reference",
		seller_confirmed_payment_reference:
			"Seller confirmed receipt (simulated record)",
		seller_rejected_payment_reference:
			"Seller asked for another payment reference",
		delivery_marked_sent: "Seller marked the item or service delivered",
		delivery_confirmed_simulation: "Buyer confirmed receipt; deal completed",
		dispute_opened: "A participant opened a dispute",
		dispute_resolved: "Administrator recorded a dispute outcome",
		terms_revision_proposed: "A participant proposed revised terms",
		terms_revision_accepted: "Both participants accepted revised terms",
		terms_revision_rejected: "The other participant declined revised terms",
	};
	return labels[eventType] ?? eventType.replaceAll("_", " ");
}

export function ledgerLabel(entryType: string): string {
	if (entryType === "seller_receipt_confirmed_simulation")
		return "Seller receipt statement · simulated";
	if (entryType === "deal_completed_simulation")
		return "Deal completion · simulated";
	if (entryType === "admin_completed_dispute_simulation")
		return "Administrator completion · simulated";
	return entryType.replaceAll("_", " ");
}
