"use client";

import Link from "next/link";

export default function AppError({
	reset,
}: {
	error: Error & { digest?: string };
	reset: () => void;
}) {
	return (
		<main className="auth-page">
			<div className="auth-brand">
				<span className="brand-mark" aria-hidden="true">
					T
				</span>
				TrustTrade
			</div>
			<section className="auth-card" role="alert">
				<p className="section-kicker">Something went wrong</p>
				<h1>We couldn't load this page.</h1>
				<p className="auth-intro">
					Your deal information is still private. Try again, or return to your
					workspace.
				</p>
				<div className="auth-actions">
					<button
						className="button button-primary"
						type="button"
						onClick={() => reset()}
					>
						Try again
					</button>
					<Link className="button button-secondary" href="/dashboard">
						My deals
					</Link>
				</div>
			</section>
			<p className="auth-footnote">
				If this keeps happening, check your connection or ask the project owner
				to confirm Supabase is available.
			</p>
		</main>
	);
}
