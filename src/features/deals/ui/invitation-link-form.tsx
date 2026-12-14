"use client";

import { useActionState } from "react";
import { regenerateInvitationAction } from "@/features/deals/server/actions";
import type { DealActionState } from "@/features/deals/ui/action-state";
import { CopyLinkButton } from "@/features/deals/ui/copy-link-button";

const initialState: DealActionState = {};

export function InvitationLinkForm({
	dealId,
	idempotencyKey,
	inviteToken,
}: {
	dealId: string;
	idempotencyKey: string;
	inviteToken: string;
}) {
	const [state, action, pending] = useActionState(
		regenerateInvitationAction,
		initialState,
	);
	return (
		<div className="invitation-refresh">
			{state.shareUrl ? (
				<div>
					<p className="notice notice-success" role="status">
						{state.success}
					</p>
					<div className="share-link-row">
						<a href={state.shareUrl}>{state.shareUrl}</a>
						<CopyLinkButton value={state.shareUrl} />
					</div>
				</div>
			) : (
				<form action={action}>
					<input type="hidden" name="dealId" value={dealId} />
					<input type="hidden" name="idempotencyKey" value={idempotencyKey} />
					<input type="hidden" name="inviteToken" value={inviteToken} />
					{state.error && (
						<p className="notice notice-error" role="alert">
							{state.error}
						</p>
					)}
					<button
						className="button button-secondary button-small"
						type="submit"
						disabled={pending}
					>
						{pending ? "Preparing a new link…" : "Generate a new invite link"}
					</button>
				</form>
			)}
		</div>
	);
}
