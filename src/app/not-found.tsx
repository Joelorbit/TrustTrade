import Link from "next/link";

export default function NotFound() {
	return (
		<main className="auth-page">
			<div className="auth-brand">
				<span className="brand-mark" aria-hidden="true">
					T
				</span>
				TrustTrade
			</div>
			<section className="auth-card">
				<p className="section-kicker">Link unavailable</p>
				<h1>This page isn't available.</h1>
				<p className="auth-intro">
					The invitation may have expired, been revoked, or already been used.
					No deal details are shown from an unavailable link.
				</p>
				<Link className="button button-primary" href="/">
					Return to TrustTrade
				</Link>
			</section>
		</main>
	);
}
