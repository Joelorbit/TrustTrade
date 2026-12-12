export const DEAL_STATUSES = [
	"draft",
	"awaiting_acceptance",
	"awaiting_payment_evidence",
	"payment_review",
	"awaiting_delivery",
	"awaiting_buyer_confirmation",
	"disputed",
	"completed",
	"cancelled",
	"expired",
] as const;

export type DealStatus = (typeof DEAL_STATUSES)[number];
export type PartyRole = "buyer" | "seller";
export type DealActorRole = PartyRole | "admin" | "system";

export type DealAction =
	| "publish"
	| "accept_terms"
	| "decline_terms"
	| "submit_payment_evidence"
	| "confirm_payment_received"
	| "reject_payment_evidence"
	| "mark_delivery_sent"
	| "confirm_delivery"
	| "open_dispute"
	| "resolve_dispute_complete"
	| "resolve_dispute_cancel"
	| "resolve_dispute_resume_delivery"
	| "cancel_draft"
	| "expire_invitation";

export interface DealActor {
	role: DealActorRole;
	/** Set by server-side authorization after loading the deal and participant. */
	isParticipant?: boolean;
	/** Set by server-side authorization; clients must never choose this value. */
	isCreator?: boolean;
}

export class InvalidDealTransitionError extends Error {
	constructor(message: string) {
		super(message);
		this.name = "InvalidDealTransitionError";
	}
}

const participantRoles: readonly DealActorRole[] = ["buyer", "seller"];
const activeDisputeStatuses: readonly DealStatus[] = [
	"awaiting_payment_evidence",
	"payment_review",
	"awaiting_delivery",
	"awaiting_buyer_confirmation",
];

/**
 * Pure lifecycle rules. Call only after server-side code has authenticated the
 * actor and loaded their role/participant relationship from trusted data.
 */
export function transitionDealStatus(
	current: DealStatus,
	action: DealAction,
	actor: DealActor,
): DealStatus {
	if (action === "publish") {
		requireParticipant(actor, action);
		requireStatus(current, "draft", action);
		return "awaiting_acceptance";
	}

	if (action === "accept_terms" || action === "decline_terms") {
		requireParticipant(actor, action);
		requireStatus(current, "awaiting_acceptance", action);

		if (actor.isCreator) {
			throw new InvalidDealTransitionError(
				"The deal creator cannot accept or decline their own invitation.",
			);
		}

		return action === "accept_terms"
			? "awaiting_payment_evidence"
			: "cancelled";
	}

	if (action === "submit_payment_evidence") {
		requireRole(actor, "buyer", action);
		requireParticipant(actor, action);
		requireStatus(current, "awaiting_payment_evidence", action);
		return "payment_review";
	}

	if (action === "confirm_payment_received") {
		requireRole(actor, "seller", action);
		requireParticipant(actor, action);
		requireStatus(current, "payment_review", action);
		return "awaiting_delivery";
	}

	if (action === "reject_payment_evidence") {
		requireRole(actor, "seller", action);
		requireParticipant(actor, action);
		requireStatus(current, "payment_review", action);
		return "awaiting_payment_evidence";
	}

	if (action === "mark_delivery_sent") {
		requireRole(actor, "seller", action);
		requireParticipant(actor, action);
		requireStatus(current, "awaiting_delivery", action);
		return "awaiting_buyer_confirmation";
	}

	if (action === "confirm_delivery") {
		requireRole(actor, "buyer", action);
		requireParticipant(actor, action);
		requireStatus(current, "awaiting_buyer_confirmation", action);
		return "completed";
	}

	if (action === "open_dispute") {
		requireParticipant(actor, action);
		if (!activeDisputeStatuses.includes(current)) {
			throw new InvalidDealTransitionError(
				`A dispute cannot be opened while a deal is ${current}.`,
			);
		}
		return "disputed";
	}

	if (action.startsWith("resolve_dispute_")) {
		requireRole(actor, "admin", action);
		requireStatus(current, "disputed", action);

		if (action === "resolve_dispute_complete") return "completed";
		if (action === "resolve_dispute_cancel") return "cancelled";
		return "awaiting_delivery";
	}

	if (action === "cancel_draft") {
		requireParticipant(actor, action);
		requireStatus(current, "draft", action);
		if (!actor.isCreator) {
			throw new InvalidDealTransitionError(
				"Only the deal creator can cancel a draft.",
			);
		}
		return "cancelled";
	}

	requireRole(actor, "system", action);
	requireStatus(current, "awaiting_acceptance", action);
	return "expired";
}

function requireParticipant(actor: DealActor, action: DealAction): void {
	if (!participantRoles.includes(actor.role) || actor.isParticipant !== true) {
		throw new InvalidDealTransitionError(
			`Only a deal participant can perform ${action}.`,
		);
	}
}

function requireRole(
	actor: DealActor,
	expected: DealActorRole,
	action: DealAction,
): void {
	if (actor.role !== expected) {
		throw new InvalidDealTransitionError(
			`Only ${expected} can perform ${action}.`,
		);
	}
}

function requireStatus(
	current: DealStatus,
	expected: DealStatus,
	action: DealAction,
): void {
	if (current !== expected) {
		throw new InvalidDealTransitionError(
			`Cannot perform ${action} while a deal is ${current}.`,
		);
	}
}
