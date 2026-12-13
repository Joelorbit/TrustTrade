import Link from "next/link";
import { AppFooter, AppHeader } from "@/features/app/app-header";
import { PlannedFeature } from "@/features/deals/ui/planned-feature";
import { requireAdmin } from "@/lib/auth/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Dispute review · TrustTrade" };

// The admin check below is finished foundation work. TT-08 replaces the
// placeholder with the open-dispute list from getOpenDisputes().
export default async function DisputeQueuePage() {
	const { claims } = await requireAdmin("/admin/disputes");
	const email =
		typeof claims.email === "string"
			? claims.email
			: "TrustTrade administrator";
	return (
		<div className="app-shell">
			<AppHeader email={email} isAdmin />
			<main className="app-main">
				<Link className="back-link" href="/dashboard">
					← Back to my deals
				</Link>
				<section className="dashboard-heading">
					<div>
						<p className="section-kicker">Administrator</p>
						<h1>Dispute queue</h1>
						<p className="page-intro">
							Review the recorded agreement and evidence, then document a
							reasoned outcome.
						</p>
					</div>
				</section>
				<section className="content-panel">
					<div className="panel-heading">
						<div>
							<h2>Open disputes</h2>
							<p>Oldest first, so nobody waits too long.</p>
						</div>
					</div>
					<PlannedFeature task="TT-08" title="List open disputes for review" />
				</section>
				<aside className="boundary-banner app-boundary">
					<span className="boundary-icon" aria-hidden="true">
						i
					</span>
					<p>
						<strong>Record, don't imply custody.</strong> Administrator outcomes
						update the audit trail; they do not move funds.
					</p>
				</aside>
			</main>
			<AppFooter />
		</div>
	);
}
