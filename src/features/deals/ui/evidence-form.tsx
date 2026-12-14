"use client";

import { useActionState } from "react";
import { addEvidenceAction } from "@/features/deals/server/actions";
import type { DealActionState } from "@/features/deals/ui/action-state";

const initialState: DealActionState = {};

export function EvidenceForm({
	dealId,
	evidenceType,
	label,
	idempotencyKey,
	paymentSubmitKey,
}: {
	dealId: string;
	evidenceType: "payment" | "delivery" | "dispute";
	label: string;
	idempotencyKey: string;
	paymentSubmitKey?: string;
}) {
	const [state, action, pending] = useActionState(
		addEvidenceAction,
		initialState,
	);
	return (
		<form
			action={action}
			className="form-stack compact-form"
			encType="multipart/form-data"
		>
			<input type="hidden" name="dealId" value={dealId} />
			<input type="hidden" name="evidenceType" value={evidenceType} />
			<input type="hidden" name="idempotencyKey" value={idempotencyKey} />
			{paymentSubmitKey && (
				<input type="hidden" name="paymentSubmitKey" value={paymentSubmitKey} />
			)}
			<label className="field-label">
				{label}
				<textarea
					name="note"
					maxLength={2000}
					rows={3}
					placeholder="Add a reference or short note."
				/>
			</label>
			<label className="field-label">
				Attach a file{" "}
				<span className="field-optional">
					Optional · JPG, PNG, WebP, PDF · max 5 MB
				</span>
				<input
					name="file"
					type="file"
					accept="image/jpeg,image/png,image/webp,application/pdf"
				/>
			</label>
			{state.error && (
				<p className="notice notice-error" role="alert">
					{state.error}
				</p>
			)}
			{state.success && (
				<p className="notice notice-success" role="status">
					{state.success}
				</p>
			)}
			<button
				className="button button-primary button-small"
				type="submit"
				disabled={pending}
			>
				{pending
					? "Saving evidence…"
					: evidenceType === "payment"
						? "Submit to seller"
						: "Add evidence"}
			</button>
		</form>
	);
}
