"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { PartyRole } from "@/features/deals/domain/deal-lifecycle";
import {
	hashInviteToken,
	isInviteToken,
} from "@/features/deals/domain/invites";
import type { DealActionState } from "@/features/deals/ui/action-state";
import { requireAdmin, requireUser } from "@/lib/auth/session";
import type { Json } from "@/lib/supabase/database.types";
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
	const deadlineAt = deadlineText
		? new Date(`${deadlineText}T23:59:59+03:00`)
		: null;
	if (
		deadlineAt &&
		(!Number.isFinite(deadlineAt.getTime()) || deadlineAt <= new Date())
	) {
		return { error: "Choose a future delivery deadline." };
	}

	await requireUser("/deals/new");
	const tokenHash = hashInviteToken(token);
	const inviteExpiresAt = new Date(
		Date.now() + 7 * 24 * 60 * 60 * 1000,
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

export async function respondToInviteAction(
	formData: FormData,
): Promise<never> {
	const token = readText(formData, "token");
	const idempotencyKey = readText(formData, "idempotencyKey");
	const accept = formData.get("accept") === "true";
	if (!isInviteToken(token) || !isValidRequestKey(idempotencyKey))
		redirect("/sign-in?error=invitation");
	await requireUser(`/invites/${token}`);
	const supabase = await createClient();
	const { data, error } = await supabase.rpc("respond_to_deal_invite", {
		p_invite_token_hash: hashInviteToken(token),
		p_accept: accept,
		p_idempotency_key: idempotencyKey,
	});
	if (error || !data) redirect(`/invites/${token}?error=unavailable`);
	if (accept) redirect(`/deals/${data}?notice=accepted`);
	redirect("/dashboard?notice=declined");
}

export async function addEvidenceAction(
	_previousState: DealActionState,
	formData: FormData,
): Promise<DealActionState> {
	const dealId = readText(formData, "dealId");
	const evidenceType = readText(formData, "evidenceType");
	const note = readText(formData, "note");
	const idempotencyKey = readText(formData, "idempotencyKey");
	const paymentSubmitKey = readText(formData, "paymentSubmitKey");
	const uploadedFile = formData.get("file");
	if (!isUuid(dealId)) return { error: "This deal link is invalid." };
	if (
		!(["payment", "delivery", "dispute"] as const).includes(
			evidenceType as "payment" | "delivery" | "dispute",
		)
	) {
		return { error: "Choose a supported evidence type." };
	}
	if (note.length > 2000)
		return { error: "Keep the note under 2,000 characters." };
	const file =
		uploadedFile instanceof File && uploadedFile.size > 0 ? uploadedFile : null;
	if (!file && !note) return { error: "Add a note or attach a file." };
	if (
		!isValidRequestKey(idempotencyKey) ||
		(evidenceType === "payment" && !isValidRequestKey(paymentSubmitKey))
	) {
		return { error: "Refresh the page and try adding evidence again." };
	}
	if (file && !(await isAllowedEvidenceFile(file))) {
		return { error: "Use a JPG, PNG, WebP, or PDF file under 5 MB." };
	}

	const { userId } = await requireUser(`/deals/${dealId}`);
	const supabase = await createClient();
	let storagePath: string | null = null;
	if (file) {
		const extension = extensionForMime(file.type);
		storagePath = `${dealId}/${userId}/${idempotencyKey}.${extension}`;
		const { error: uploadError } = await supabase.storage
			.from("deal-evidence")
			.upload(storagePath, file, { contentType: file.type, upsert: false });
		if (uploadError) {
			// A retry may find the exact object already uploaded by its previous request.
			const { data: recoveredEvidenceId, error: recoveryError } =
				await supabase.rpc("add_deal_evidence", {
					p_deal_id: dealId,
					p_evidence_type: evidenceType as "payment" | "delivery" | "dispute",
					p_storage_path: storagePath,
					p_note: note,
					p_idempotency_key: idempotencyKey,
				});
			if (recoveryError || !recoveredEvidenceId) {
				return {
					error:
						"The evidence file couldn't be uploaded. Check the file and try again.",
				};
			}
			return await finishEvidence(
				dealId,
				evidenceType,
				recoveredEvidenceId,
				paymentSubmitKey,
				supabase,
			);
		}
	}

	const { data: evidenceId, error } = await supabase.rpc("add_deal_evidence", {
		p_deal_id: dealId,
		p_evidence_type: evidenceType as "payment" | "delivery" | "dispute",
		p_storage_path: storagePath,
		p_note: note,
		p_idempotency_key: idempotencyKey,
	});
	if (error || !evidenceId) {
		if (storagePath)
			await supabase.storage.from("deal-evidence").remove([storagePath]);
		return {
			error: "You can't add this evidence in the deal's current state.",
		};
	}

	return finishEvidence(
		dealId,
		evidenceType,
		evidenceId,
		paymentSubmitKey,
		supabase,
	);
}

export async function reviewPaymentAction(formData: FormData): Promise<never> {
	const dealId = readText(formData, "dealId");
	const evidenceId = readText(formData, "evidenceId");
	const idempotencyKey = readText(formData, "idempotencyKey");
	const received = formData.get("received") === "true";
	if (
		!isUuid(dealId) ||
		!isUuid(evidenceId) ||
		!isValidRequestKey(idempotencyKey)
	)
		redirect("/dashboard?error=deal");
	await requireUser(`/deals/${dealId}`);
	const supabase = await createClient();
	const { error } = await supabase.rpc("review_payment_evidence", {
		p_deal_id: dealId,
		p_evidence_id: evidenceId,
		p_received: received,
		p_idempotency_key: idempotencyKey,
	});
	if (error) redirect(`/deals/${dealId}?error=payment-review`);
	revalidatePath(`/deals/${dealId}`);
	redirect(
		`/deals/${dealId}?notice=${received ? "payment-confirmed" : "payment-rejected"}`,
	);
}

export async function markDeliverySentAction(
	formData: FormData,
): Promise<never> {
	const dealId = readText(formData, "dealId");
	const idempotencyKey = readText(formData, "idempotencyKey");
	if (!isUuid(dealId) || !isValidRequestKey(idempotencyKey))
		redirect("/dashboard?error=deal");
	await requireUser(`/deals/${dealId}`);
	const supabase = await createClient();
	const { error } = await supabase.rpc("mark_delivery_sent", {
		p_deal_id: dealId,
		p_idempotency_key: idempotencyKey,
	});
	if (error) redirect(`/deals/${dealId}?error=delivery`);
	revalidatePath(`/deals/${dealId}`);
	redirect(`/deals/${dealId}?notice=delivery-sent`);
}

export async function confirmDeliveryAction(
	formData: FormData,
): Promise<never> {
	const dealId = readText(formData, "dealId");
	const idempotencyKey = readText(formData, "idempotencyKey");
	if (!isUuid(dealId) || !isValidRequestKey(idempotencyKey))
		redirect("/dashboard?error=deal");
	await requireUser(`/deals/${dealId}`);
	const supabase = await createClient();
	const { error } = await supabase.rpc("confirm_deal_delivery", {
		p_deal_id: dealId,
		p_idempotency_key: idempotencyKey,
	});
	if (error) redirect(`/deals/${dealId}?error=confirmation`);
	revalidatePath(`/deals/${dealId}`);
	redirect(`/deals/${dealId}?notice=completed`);
}

export async function openDisputeAction(formData: FormData): Promise<never> {
	const dealId = readText(formData, "dealId");
	const reason = readText(formData, "reason");
	const idempotencyKey = readText(formData, "idempotencyKey");
	if (!isUuid(dealId) || !isValidRequestKey(idempotencyKey))
		redirect("/dashboard?error=deal");
	if (!reason || reason.length > 3000)
		redirect(`/deals/${dealId}?error=dispute-reason`);
	await requireUser(`/deals/${dealId}`);
	const supabase = await createClient();
	const { error } = await supabase.rpc("open_deal_dispute", {
		p_deal_id: dealId,
		p_reason: reason,
		p_idempotency_key: idempotencyKey,
	});
	if (error) redirect(`/deals/${dealId}?error=dispute`);
	revalidatePath(`/deals/${dealId}`);
	redirect(`/deals/${dealId}?notice=dispute-opened`);
}

export async function resolveDisputeAction(formData: FormData): Promise<never> {
	const dealId = readText(formData, "dealId");
	const outcome = readText(formData, "outcome");
	const resolution = readText(formData, "resolution");
	const idempotencyKey = readText(formData, "idempotencyKey");
	if (!isUuid(dealId) || !isValidRequestKey(idempotencyKey))
		redirect("/admin/disputes");
	await requireAdmin(`/deals/${dealId}`);
	if (
		!(["complete", "cancel", "resume_delivery"] as const).includes(
			outcome as "complete" | "cancel" | "resume_delivery",
		)
	) {
		redirect(`/deals/${dealId}?error=resolution`);
	}
	const supabase = await createClient();
	const { error } = await supabase.rpc("resolve_deal_dispute", {
		p_deal_id: dealId,
		p_outcome: outcome as "complete" | "cancel" | "resume_delivery",
		p_resolution: resolution,
		p_idempotency_key: idempotencyKey,
	});
	if (error) redirect(`/deals/${dealId}?error=resolution`);
	revalidatePath("/admin/disputes");
	revalidatePath(`/deals/${dealId}`);
	redirect(`/deals/${dealId}?notice=dispute-resolved`);
}

export async function revokeInvitationAction(
	formData: FormData,
): Promise<never> {
	const dealId = readText(formData, "dealId");
	const idempotencyKey = readText(formData, "idempotencyKey");
	if (!isUuid(dealId) || !isValidRequestKey(idempotencyKey))
		redirect("/dashboard?error=deal");
	await requireUser(`/deals/${dealId}`);
	const supabase = await createClient();
	const { error } = await supabase.rpc("revoke_deal_invitation", {
		p_deal_id: dealId,
		p_idempotency_key: idempotencyKey,
	});
	if (error) redirect(`/deals/${dealId}?error=revoke`);
	revalidatePath("/dashboard");
	redirect(`/deals/${dealId}?notice=invitation-revoked`);
}

export async function regenerateInvitationAction(
	_previousState: DealActionState,
	formData: FormData,
): Promise<DealActionState> {
	const dealId = readText(formData, "dealId");
	const idempotencyKey = readText(formData, "idempotencyKey");
	const token = readText(formData, "inviteToken");
	if (
		!isUuid(dealId) ||
		!isValidRequestKey(idempotencyKey) ||
		!isInviteToken(token)
	) {
		return { error: "Refresh the page and try again." };
	}
	await requireUser(`/deals/${dealId}`);
	const expiresAt = new Date(
		Date.now() + 7 * 24 * 60 * 60 * 1000,
	).toISOString();
	const supabase = await createClient();
	const { error } = await supabase.rpc("regenerate_deal_invitation", {
		p_deal_id: dealId,
		p_invite_token_hash: hashInviteToken(token),
		p_invite_expires_at: expiresAt,
		p_idempotency_key: idempotencyKey,
	});
	if (error)
		return { error: "This deal invitation can no longer be refreshed." };
	const origin = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
	return {
		success:
			"A new invitation link is ready. The previous link has been disabled.",
		shareUrl: new URL(`/invites/${token}`, origin).toString(),
	};
}

export async function proposeTermsRevisionAction(
	formData: FormData,
): Promise<never> {
	const dealId = readText(formData, "dealId");
	const idempotencyKey = readText(formData, "idempotencyKey");
	if (!isUuid(dealId) || !isValidRequestKey(idempotencyKey))
		redirect("/dashboard?error=deal");
	const title = readText(formData, "title");
	const description = readText(formData, "description");
	const deliveryTerms = readText(formData, "deliveryTerms");
	const amount = parseEtbAmount(readText(formData, "amount"));
	const deadlineText = readText(formData, "deadline");
	const deadlineAt = deadlineText
		? new Date(`${deadlineText}T23:59:59+03:00`)
		: null;
	if (
		!title ||
		title.length > 160 ||
		!amount ||
		!deliveryTerms ||
		deliveryTerms.length > 2000 ||
		description.length > 5000 ||
		(deadlineAt &&
			(!Number.isFinite(deadlineAt.getTime()) || deadlineAt <= new Date()))
	)
		redirect(`/deals/${dealId}?error=terms`);
	await requireUser(`/deals/${dealId}`);
	const terms: Json = {
		title,
		description,
		amount_minor: amount,
		currency: "ETB",
		delivery_terms: deliveryTerms,
		deadline_at: deadlineAt?.toISOString() ?? null,
	};
	const supabase = await createClient();
	const { error } = await supabase.rpc("propose_terms_revision", {
		p_deal_id: dealId,
		p_terms: terms,
		p_idempotency_key: idempotencyKey,
	});
	if (error) redirect(`/deals/${dealId}?error=terms`);
	revalidatePath(`/deals/${dealId}`);
	redirect(`/deals/${dealId}?notice=terms-proposed`);
}

export async function respondToTermsRevisionAction(
	formData: FormData,
): Promise<never> {
	const dealId = readText(formData, "dealId");
	const idempotencyKey = readText(formData, "idempotencyKey");
	if (!isUuid(dealId) || !isValidRequestKey(idempotencyKey))
		redirect("/dashboard?error=deal");
	await requireUser(`/deals/${dealId}`);
	const supabase = await createClient();
	const { error } = await supabase.rpc("respond_to_terms_revision", {
		p_deal_id: dealId,
		p_accept: formData.get("accept") === "true",
		p_idempotency_key: idempotencyKey,
	});
	if (error) redirect(`/deals/${dealId}?error=terms-response`);
	revalidatePath(`/deals/${dealId}`);
	redirect(`/deals/${dealId}?notice=terms-response`);
}

function readText(formData: FormData, key: string): string {
	const value = formData.get(key);
	return typeof value === "string" ? value.trim() : "";
}

function isValidRequestKey(value: string): boolean {
	return /^[A-Za-z0-9_-]{16,100}$/.test(value);
}

function parseEtbAmount(value: string): number | null {
	if (!/^\d{1,12}(?:\.\d{1,2})?$/.test(value)) return null;
	const minor = Math.round(Number(value) * 100);
	return Number.isSafeInteger(minor) && minor > 0 ? minor : null;
}

function isUuid(value: string): boolean {
	return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
		value,
	);
}

async function isAllowedEvidenceFile(file: File): Promise<boolean> {
	if (
		file.size <= 0 ||
		file.size > 5 * 1024 * 1024 ||
		extensionForMime(file.type) === null
	)
		return false;
	const header = new Uint8Array(await file.slice(0, 12).arrayBuffer());
	if (file.type === "image/jpeg")
		return header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
	if (file.type === "image/png")
		return header.slice(0, 8).join(",") === "137,80,78,71,13,10,26,10";
	if (file.type === "image/webp") {
		return (
			String.fromCharCode(...header.slice(0, 4)) === "RIFF" &&
			String.fromCharCode(...header.slice(8, 12)) === "WEBP"
		);
	}
	if (file.type === "application/pdf")
		return String.fromCharCode(...header.slice(0, 5)) === "%PDF-";
	return false;
}

async function finishEvidence(
	dealId: string,
	evidenceType: string,
	evidenceId: string,
	paymentSubmitKey: string,
	supabase: Awaited<ReturnType<typeof createClient>>,
): Promise<DealActionState> {
	if (evidenceType === "payment") {
		const { error: submitError } = await supabase.rpc(
			"submit_payment_evidence",
			{
				p_deal_id: dealId,
				p_evidence_id: evidenceId,
				p_idempotency_key: paymentSubmitKey,
			},
		);
		if (submitError) {
			return {
				error:
					"Evidence was saved, but payment submission didn't finish. Refresh and try again.",
			};
		}
	}

	revalidatePath(`/deals/${dealId}`);
	return {
		success:
			evidenceType === "payment"
				? "Payment reference submitted to the seller."
				: "Evidence added to the deal.",
	};
}

function extensionForMime(mime: string): string | null {
	const extensions: Record<string, string> = {
		"image/jpeg": "jpg",
		"image/png": "png",
		"image/webp": "webp",
		"application/pdf": "pdf",
	};
	return extensions[mime] ?? null;
}
