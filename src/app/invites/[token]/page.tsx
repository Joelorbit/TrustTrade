import { randomUUID } from "node:crypto";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AppFooter } from "@/features/app/app-header";
import {
	hashInviteToken,
	isInviteToken,
} from "@/features/deals/domain/invites";
import { formatDate, formatEtb } from "@/features/deals/domain/presentation";
import { respondToInviteAction } from "@/features/deals/server/actions";
import { IdempotencyField } from "@/features/deals/ui/idempotency-field";
import { getVerifiedClaims } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const metadata = {
	title: "Review deal invitation · TrustTrade",
	referrer: "no-referrer" as const,
};

export default async function InvitePage({
	params,
	searchParams,
}: {
	params: Promise<{ token: string }>;
	searchParams: Promise<{ error?: string }>;
}) {
	const [{ token }, query] = await Promise.all([params, searchParams]);
	if (!isInviteToken(token)) notFound();
	const claims = await getVerifiedClaims();
	if (!claims?.sub) {
		const next = `/invites/${token}`;
		return (
			<main className="auth-page">
				<div className="auth-brand">
					<span className="brand-mark">T</span>TrustTrade
				</div>
				<section className="auth-card">
					<p className="section-kicker">Private deal invitation</p>
					<h1>Sign in to review the terms.</h1>
					<p className="auth-intro">
						Deal details stay private until you sign in. The invitation is
						single-use and expires after seven days.
					</p>
					<div className="auth-actions">
						<Link
							className="button button-primary"
							href={`/sign-in?next=${encodeURIComponent(next)}`}
						>
							Sign in
						</Link>
						<Link
							className="button button-secondary"
							href={`/sign-up?next=${encodeURIComponent(next)}`}
						>
							Create an account
						</Link>
					</div>
				</section>
				<AppFooter />
			</main>
		);
	}

	const supabase = await createClient();
	const { data, error } = await supabase.rpc("preview_deal_invite", {
		p_invite_token_hash: hashInviteToken(token),
	});
	const deal = data?.[0];
	if (error || !deal) {
		return (
			<main className="auth-page">
				<div className="auth-brand">
					<span className="brand-mark">T</span>TrustTrade
				</div>
				<section className="auth-card">
					<p className="section-kicker">Invitation unavailable</p>
					<h1>This deal link has expired or was already used.</h1>
					<p className="auth-intro">
						Ask the person who shared it to create a new invitation. No deal
						information is available from this link.
					</p>
					<Link className="button button-secondary" href="/dashboard">
						Go to my deals
					</Link>
				</section>
				<AppFooter />
			</main>
		);
	}

	return (
		<main className="invite-page">
			<div className="auth-brand">
				<span className="brand-mark">T</span>TrustTrade
			</div>
			<section className="invite-card">
				<p className="section-kicker">
					Deal invitation · from {deal.creator_name || "TrustTrade user"}
				</p>
				<h1>Review the agreement</h1>
				<p className="page-intro">
					Accept only if these terms match what you agreed together.
				</p>
				<div className="terms-summary">
					<div className="terms-summary-row">
						<span>Item or service</span>
						<strong>{deal.title}</strong>
					</div>
					{deal.description && (
						<div className="terms-summary-row">
							<span>Description</span>
							<p>{deal.description}</p>
						</div>
					)}
					<div className="terms-summary-row">
						<span>Amount</span>
						<strong>{formatEtb(deal.amount_minor, deal.currency)}</strong>
					</div>
					<div className="terms-summary-row">
						<span>Creator's role</span>
						<strong>{deal.creator_role}</strong>
					</div>
					<div className="terms-summary-row">
						<span>Delivery or handover</span>
						<p>{deal.delivery_terms}</p>
					</div>
					<div className="terms-summary-row">
						<span>Target date</span>
						<strong>{formatDate(deal.deadline_at)}</strong>
					</div>
				</div>
				{query.error && (
					<p className="notice notice-error" role="alert">
						The invitation could not be accepted. It may have expired or been
						used.
					</p>
				)}
				<form action={respondToInviteAction} className="invite-actions">
					<input type="hidden" name="token" value={token} />
					<IdempotencyField value={randomUUID()} />
					<button
						className="button button-primary"
						type="submit"
						name="accept"
						value="true"
					>
						Accept these terms
					</button>
					<button
						className="button button-secondary"
						type="submit"
						name="accept"
						value="false"
					>
						Decline invitation
					</button>
				</form>
				<p className="form-hint">
					Accepting records your agreement to this version. No funds are held or
					transferred through TrustTrade.
				</p>
			</section>
			<AppFooter />
		</main>
	);
}
