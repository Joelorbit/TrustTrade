import Link from "next/link";
import { notFound } from "next/navigation";
import { AppFooter } from "@/features/app/app-header";
import { isInviteToken } from "@/features/deals/domain/invites";
import { PlannedFeature } from "@/features/deals/ui/planned-feature";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const metadata = {
	title: "Review deal invitation · TrustTrade",
	// The token in this URL is a secret: never send it to other sites.
	referrer: "no-referrer" as const,
};

// TT-05 replaces this placeholder with the real invitation review:
// a sign-in prompt for visitors, the terms preview, and accept/decline.
export default async function InvitePage({
	params,
}: {
	params: Promise<{ token: string }>;
}) {
	const { token } = await params;
	if (!isInviteToken(token)) notFound();
	return (
		<main className="auth-page">
			<div className="auth-brand">
				<span className="brand-mark">T</span>TrustTrade
			</div>
			<section className="auth-card">
				<p className="section-kicker">Private deal invitation</p>
				<h1>Invitation review is coming soon.</h1>
				<p className="auth-intro">
					Keep this link. Deal details stay private, and the link expires seven
					days after the deal was created.
				</p>
				<PlannedFeature
					task="TT-05"
					title="Sign in, review the terms, and accept or decline"
				/>
				<div className="auth-actions">
					<Link className="button button-secondary" href="/dashboard">
						Go to my deals
					</Link>
				</div>
			</section>
			<AppFooter />
		</main>
	);
}
