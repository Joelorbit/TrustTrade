"use server";

// Deal server actions. Every export of this file is callable from the browser,
// so each action must validate its input, call requireUser()/requireAdmin(),
// and change data only through one database RPC (see the migrations).
//
// createDealAction below is the reference pattern. Team tasks add the other
// actions here; the task files in docs/tasks/ list each action's name and RPC:
//   TT-05 respondToInviteAction, revokeInvitationAction, regenerateInvitationAction
//   TT-06 addEvidenceAction, reviewPaymentAction
//   TT-07 markDeliverySentAction, confirmDeliveryAction,
//         proposeTermsRevisionAction, respondToTermsRevisionAction
//   TT-08 openDisputeAction, resolveDisputeAction

import type { PartyRole } from "@/features/deals/domain/deal-lifecycle";
import {
	hashInviteToken,
	isInviteToken,
} from "@/features/deals/domain/invites";
import {
	INVITE_LIFETIME_MS,
	isValidRequestKey,
	parseDeadline,
	parseEtbAmount,
	readText,
} from "@/features/deals/server/validation";
import type { DealActionState } from "@/features/deals/ui/action-state";
import { requireUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export async function createDealAction(
	_previousState: DealActionState,
	formData: FormData,
): Promise<DealActionState> {
	const title = readText(formData, "title");
	const description = readText(formData, "description");
	const amountText = readText(formData, "amount");
	const deliveryTerms = readText(formData, "deliveryTerms");
	const creatorRole = readText(formData, "creatorRole");
	const deadlineText = readText(formData, "deadline");
	const amount = parseEtbAmount(amountText);
	if (!title || title.length > 160)
		return { error: "Add a title between 1 and 160 characters." };
	if (!amount)
		return { error: "Enter a valid ETB amount, such as 850 or 850.50." };
	if (!deliveryTerms || deliveryTerms.length > 2000)
		return { error: "Describe the delivery or handover plan." };
	if (description.length > 5000)
		return { error: "Keep the description under 5,000 characters." };
	const idempotencyKey = readText(formData, "idempotencyKey");
	const token = readText(formData, "inviteToken");
	if (!isValidRequestKey(idempotencyKey) || !isInviteToken(token)) {
		return { error: "Refresh the page and try creating the deal again." };
	}
	if (creatorRole !== "buyer" && creatorRole !== "seller")
		return { error: "Choose whether you are the buyer or seller." };
	const deadlineAt = parseDeadline(deadlineText);
	if (deadlineAt === "invalid") {
		return { error: "Choose a future delivery deadline." };
	}

	await requireUser("/deals/new");
	const tokenHash = hashInviteToken(token);
	const inviteExpiresAt = new Date(
		Date.now() + INVITE_LIFETIME_MS,
	).toISOString();
	const supabase = await createClient();
	const { data, error } = await supabase.rpc("create_deal", {
		p_title: title,
		p_description: description,
		p_amount_minor: amount,
		p_currency: "ETB",
		p_delivery_terms: deliveryTerms,
		p_deadline_at: deadlineAt?.toISOString() ?? null,
		p_creator_role: creatorRole as PartyRole,
		p_invite_token_hash: tokenHash,
		p_invite_expires_at: inviteExpiresAt,
		p_idempotency_key: idempotencyKey,
	});
	if (error || !data)
		return {
			error:
				"We couldn't create the deal. Check your connection and try again.",
		};

	const origin = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
	const shareUrl = new URL(`/invites/${token}`, origin).toString();
	return {
		success: "Deal created. Share this private link with the other person.",
		shareUrl,
		dealId: data,
	};
}
