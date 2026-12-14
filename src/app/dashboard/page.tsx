import Link from "next/link";
import { AppFooter, AppHeader } from "@/features/app/app-header";
import { getMyDeals } from "@/features/deals/data/queries";
import {
	formatDate,
	formatEtb,
	statusLabels,
} from "@/features/deals/domain/presentation";
import { isAdminClaims, requireUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "My deals · TrustTrade" };

export default async function DashboardPage({
	searchParams,
}: {
	searchParams: Promise<{ notice?: string; error?: string }>;
}) {
	const { claims } = await requireUser("/dashboard");
	const [deals, params] = await Promise.all([getMyDeals(), searchParams]);
	const email =
		typeof claims.email === "string" ? claims.email : "Signed-in user";
	const activeCount = deals.filter(
		(deal) => !["completed", "cancelled", "expired"].includes(deal.status),
	).length;
	const completedCount = deals.filter(
		(deal) => deal.status === "completed",
	).length;

	return (
		<div className="app-shell">
			<AppHeader email={email} isAdmin={isAdminClaims(claims)} />
			<main className="app-main">
				{params.error === "admin" && (
					<p className="notice notice-error">
						Only administrators can open the dispute review.
					</p>
				)}
				{params.error === "deal" && (
					<p className="notice notice-error">
						That action couldn't be completed. Open the deal and try again.
					</p>
				)}
				{params.notice === "password-changed" && (
					<p className="notice notice-success">Your password was changed.</p>
				)}
				{params.notice === "declined" && (
					<p className="notice notice-success">
						You declined the invitation. The creator can see the deal was
						declined.
					</p>
				)}
				<section className="dashboard-heading">
					<div>
						<p className="section-kicker">Your workspace</p>
						<h1>My deals</h1>
						<p className="page-intro">
							A shared record of terms, payment references, delivery, and any
							issues.
						</p>
					</div>
					<Link className="button button-primary" href="/deals/new">
						Create a deal <span aria-hidden="true">+</span>
					</Link>
				</section>
				<section className="summary-grid" aria-label="Deal summary">
					<div className="summary-card">
						<span>All deals</span>
						<strong>{deals.length}</strong>
					</div>
					<div className="summary-card">
						<span>In progress</span>
						<strong>{activeCount}</strong>
					</div>
					<div className="summary-card">
						<span>Completed</span>
						<strong>{completedCount}</strong>
					</div>
				</section>
				<section className="content-panel">
					<div className="panel-heading">
						<div>
							<h2>Recent activity</h2>
							<p>Only deals you participate in are shown here.</p>
						</div>
					</div>
					{deals.length === 0 ? (
						<div className="empty-state">
							<span className="empty-mark" aria-hidden="true">
								↗
							</span>
							<h3>Your first deal starts with clear terms.</h3>
							<p>
								Add the agreed amount and handover plan, then privately share
								the invitation link.
							</p>
							<Link className="button button-secondary" href="/deals/new">
								Create your first deal
							</Link>
						</div>
					) : (
						<div className="deal-list">
							{deals.map((deal) => (
								<Link
									className="deal-list-item"
									href={`/deals/${deal.id}`}
									key={deal.id}
								>
									<span className="deal-list-icon" aria-hidden="true">
										T
									</span>
									<span className="deal-list-main">
										<strong>{deal.title}</strong>
										<small>Updated {formatDate(deal.updated_at)}</small>
									</span>
									<span className={`status-pill status-${deal.status}`}>
										<span className="status-dot" />
										{statusLabels[deal.status]}
									</span>
									<strong className="deal-list-amount">
										{formatEtb(deal.amount_minor, deal.currency)}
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
						<strong>Payment handling is simulated.</strong> The other party
						records whether they received payment. TrustTrade does not verify or
						move funds.
					</p>
				</aside>
			</main>
			<AppFooter />
		</div>
	);
}
