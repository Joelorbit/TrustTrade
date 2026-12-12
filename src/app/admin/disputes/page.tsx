import Link from "next/link";
import { AppFooter, AppHeader } from "@/features/app/app-header";
import { getOpenDisputes } from "@/features/deals/data/queries";
import { formatDate, formatEtb } from "@/features/deals/domain/presentation";
import { requireAdmin } from "@/lib/auth/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Dispute review · TrustTrade" };

export default async function DisputeQueuePage() {
	const { claims } = await requireAdmin("/admin/disputes");
	const disputes = await getOpenDisputes();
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
							<p>{disputes.length} waiting for review</p>
						</div>
					</div>
					{disputes.length === 0 ? (
						<div className="empty-state compact-empty">
							<h3>No open disputes</h3>
							<p>New disputes will appear here for review.</p>
						</div>
					) : (
						<div className="deal-list">
							{disputes.map((item) => (
								<Link
									className="deal-list-item dispute-list-item"
									href={`/deals/${item.deal_id}`}
									key={item.id}
								>
									<span
										className="deal-list-icon dispute-mark"
										aria-hidden="true"
									>
										!
									</span>
									<span className="deal-list-main">
										<strong>{item.deal?.title ?? "Deal"}</strong>
										<small>
											Opened {formatDate(item.opened_at)} · {item.reason}
										</small>
									</span>
									<span className="status-pill status-disputed">
										Open dispute
									</span>
									<strong className="deal-list-amount">
										{item.deal
											? formatEtb(item.deal.amount_minor, item.deal.currency)
											: ""}
									</strong>
								</Link>
							))}
						</div>
					)}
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
