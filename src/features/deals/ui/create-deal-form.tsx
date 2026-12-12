"use client";

import { type FormEvent, useActionState, useState } from "react";
import { createDealAction } from "@/features/deals/server/actions";
import type { DealActionState } from "@/features/deals/ui/action-state";
import { CopyLinkButton } from "@/features/deals/ui/copy-link-button";

const initialState: DealActionState = {};

export function CreateDealForm({
	idempotencyKey,
	inviteToken,
}: {
	idempotencyKey: string;
	inviteToken: string;
}) {
	const [state, action, pending] = useActionState(
		createDealAction,
		initialState,
	);
	const [review, setReview] = useState<{
		title: string;
		description: string;
		amount: string;
		role: string;
		delivery: string;
		deadline: string;
	} | null>(null);
	function handleSubmit(event: FormEvent<HTMLFormElement>) {
		if (review) return;
		event.preventDefault();
		const values = new FormData(event.currentTarget);
		setReview({
			title: String(values.get("title") ?? ""),
			description: String(values.get("description") ?? ""),
			amount: String(values.get("amount") ?? ""),
			role: String(values.get("creatorRole") ?? ""),
			delivery: String(values.get("deliveryTerms") ?? ""),
			deadline: String(values.get("deadline") ?? ""),
		});
	}
	return (
		<div>
			{!state.dealId && (
				<form
					action={action}
					className="form-stack deal-form"
					onSubmit={handleSubmit}
					onChange={() => setReview(null)}
				>
					<input type="hidden" name="idempotencyKey" value={idempotencyKey} />
					<input type="hidden" name="inviteToken" value={inviteToken} />
					<label className="field-label">
						What are you trading?
						<input
							name="title"
							maxLength={160}
							placeholder="For example, handmade coffee table"
							required
						/>
					</label>
					<label className="field-label">
						Short description <span className="field-optional">Optional</span>
						<textarea
							name="description"
							maxLength={5000}
							rows={3}
							placeholder="Condition, quantity, or any details both people should know."
						/>
					</label>
					<div className="form-grid">
						<label className="field-label">
							Agreed amount (ETB)
							<input
								name="amount"
								type="number"
								min="0.01"
								step="0.01"
								inputMode="decimal"
								placeholder="8500.00"
								required
							/>
						</label>
						<label className="field-label">
							Your role
							<select name="creatorRole" defaultValue="seller" required>
								<option value="seller">I'm the seller</option>
								<option value="buyer">I'm the buyer</option>
							</select>
						</label>
					</div>
					<label className="field-label">
						Delivery or handover plan
						<textarea
							name="deliveryTerms"
							maxLength={2000}
							rows={3}
							placeholder="Where and how will the item or service be handed over?"
							required
						/>
					</label>
					<label className="field-label">
						Target date <span className="field-optional">Optional</span>
						<input name="deadline" type="date" />
					</label>
					{state.error && (
						<p className="notice notice-error" role="alert">
							{state.error}
						</p>
					)}
					{review && (
						<section className="review-summary" aria-live="polite">
							<p className="section-kicker">Please check before sharing</p>
							<h2>{review.title}</h2>
							<p>
								<strong>Description:</strong>{" "}
								{review.description || "No additional description"}
							</p>
							<p>
								<strong>Amount:</strong> ETB {review.amount}
							</p>
							<p>
								<strong>Your role:</strong> {review.role}
							</p>
							<p>
								<strong>Delivery plan:</strong> {review.delivery}
							</p>
							<p>
								<strong>Target date:</strong>{" "}
								{review.deadline || "No deadline set"}
							</p>
							<p className="form-hint">
								The invited person will review these terms before accepting. No
								funds move through TrustTrade.
							</p>
						</section>
					)}
					<div className="form-submit-actions">
						{review && (
							<button
								className="button button-secondary"
								type="button"
								onClick={() => setReview(null)}
							>
								Edit terms
							</button>
						)}
						<button
							className="button button-primary form-submit"
							type="submit"
							disabled={pending}
						>
							{pending
								? "Creating deal…"
								: review
									? "Create deal and invite"
									: "Review the terms"}
						</button>
					</div>
				</form>
			)}
			{state.shareUrl && (
				<section className="share-result" aria-live="polite">
					<p className="notice notice-success">{state.success}</p>
					<div className="share-link-row">
						<a href={state.shareUrl}>{state.shareUrl}</a>
						<CopyLinkButton value={state.shareUrl} />
					</div>
					<p className="form-hint">
						This invitation expires in 7 days and can be used once. Share it
						privately with the other person.
					</p>
					<a className="text-link" href={`/deals/${state.dealId}`}>
						Open the deal →
					</a>
				</section>
			)}
		</div>
	);
}
