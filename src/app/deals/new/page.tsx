import { randomBytes, randomUUID } from "node:crypto";
import Link from "next/link";
import { AppFooter, AppHeader } from "@/features/app/app-header";
import { CreateDealForm } from "@/features/deals/ui/create-deal-form";
import { isAdminClaims, requireUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Create a deal · TrustTrade" };

export default async function NewDealPage() {
	const { claims } = await requireUser("/deals/new");
	const email =
		typeof claims.email === "string" ? claims.email : "Signed-in user";
	return (
		<div className="app-shell">
			<AppHeader email={email} isAdmin={isAdminClaims(claims)} />
			<main className="app-main narrow-main">
				<Link className="back-link" href="/dashboard">
					← Back to my deals
				</Link>
				<section className="form-page-heading">
					<p className="section-kicker">New agreement</p>
					<h1>Put the deal in writing.</h1>
					<p className="page-intro">
						Enter the terms you already agreed on. The other person will review
						them before the deal moves forward.
					</p>
				</section>
				<div className="content-panel form-panel">
					<CreateDealForm
						idempotencyKey={randomUUID()}
						inviteToken={randomBytes(32).toString("base64url")}
					/>
				</div>
				<div className="info-note">
					<strong>What happens next?</strong>
					<span>
						We create a private invitation link. The other person must sign in
						to review the terms. The link expires after seven days.
					</span>
				</div>
			</main>
			<AppFooter />
		</div>
	);
}
