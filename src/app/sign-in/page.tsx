import Link from "next/link";
import { AuthForm } from "@/features/auth/auth-form";

export const metadata = { title: "Sign in · TrustTrade" };

export default async function SignInPage({
	searchParams,
}: {
	searchParams: Promise<{ next?: string; message?: string; error?: string }>;
}) {
	const params = await searchParams;
	return (
		<main className="auth-page">
			<div className="auth-brand">
				<span className="brand-mark">T</span>TrustTrade
			</div>
			<section className="auth-card">
				<p className="section-kicker">Welcome back</p>
				<h1>Sign in to your account</h1>
				<p className="auth-intro">
					Pick up where you left off and keep both sides on the same page.
				</p>
				{params.message === "check-email" && (
					<p className="notice notice-success">
						Check your email for a confirmation link.
					</p>
				)}
				{params.error === "invitation" && (
					<p className="notice notice-error">
						That deal link is not valid. Ask the other person to send a new one.
					</p>
				)}
				{params.error && params.error !== "invitation" && (
					<p className="notice notice-error">
						That confirmation link is invalid or expired. Try signing in again.
					</p>
				)}
				<AuthForm mode="sign-in" nextPath={params.next} />
				<p className="auth-switch">
					New to TrustTrade?{" "}
					<Link
						href={
							params.next
								? `/sign-up?next=${encodeURIComponent(params.next)}`
								: "/sign-up"
						}
					>
						Create an account
					</Link>
				</p>
			</section>
			<p className="auth-footnote">
				TrustTrade records agreements and deal events. It does not hold or
				transfer money.
			</p>
		</main>
	);
}
