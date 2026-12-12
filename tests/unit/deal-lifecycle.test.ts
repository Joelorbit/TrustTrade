import { describe, expect, it } from "vitest";
import {
	InvalidDealTransitionError,
	transitionDealStatus,
} from "../../src/features/deals/domain/deal-lifecycle";

describe("deal lifecycle", () => {
	it("moves an accepted deal through simulated payment and delivery", () => {
		const buyer = { role: "buyer" as const, isParticipant: true };
		const seller = { role: "seller" as const, isParticipant: true };

		expect(transitionDealStatus("draft", "publish", seller)).toBe(
			"awaiting_acceptance",
		);
		expect(
			transitionDealStatus("awaiting_acceptance", "accept_terms", {
				...buyer,
				isCreator: false,
			}),
		).toBe("awaiting_payment_evidence");
		expect(
			transitionDealStatus(
				"awaiting_payment_evidence",
				"submit_payment_evidence",
				buyer,
			),
		).toBe("payment_review");
		expect(
			transitionDealStatus(
				"payment_review",
				"confirm_payment_received",
				seller,
			),
		).toBe("awaiting_delivery");
		expect(
			transitionDealStatus("awaiting_delivery", "mark_delivery_sent", seller),
		).toBe("awaiting_buyer_confirmation");
		expect(
			transitionDealStatus(
				"awaiting_buyer_confirmation",
				"confirm_delivery",
				buyer,
			),
		).toBe("completed");
	});

	it("does not let an uninvited person or deal creator accept terms", () => {
		expect(() =>
			transitionDealStatus("awaiting_acceptance", "accept_terms", {
				role: "buyer",
				isParticipant: false,
				isCreator: false,
			}),
		).toThrow(InvalidDealTransitionError);

		expect(() =>
			transitionDealStatus("awaiting_acceptance", "accept_terms", {
				role: "seller",
				isParticipant: true,
				isCreator: true,
			}),
		).toThrow("cannot accept or decline their own invitation");
	});

	it("only lets the seller confirm payment receipt", () => {
		expect(() =>
			transitionDealStatus("payment_review", "confirm_payment_received", {
				role: "buyer",
				isParticipant: true,
			}),
		).toThrow("Only seller");
	});

	it("allows either party to open a dispute during an active deal", () => {
		expect(
			transitionDealStatus("awaiting_delivery", "open_dispute", {
				role: "buyer",
				isParticipant: true,
			}),
		).toBe("disputed");
	});

	it("does not allow a completed deal to be changed", () => {
		expect(() =>
			transitionDealStatus("completed", "open_dispute", {
				role: "seller",
				isParticipant: true,
			}),
		).toThrow("cannot be opened");
	});
});
