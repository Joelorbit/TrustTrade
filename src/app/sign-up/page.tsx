import Link from "next/link";
import { AuthForm } from "@/features/auth/auth-form";

export const metadata = { title: "Create account · TrustTrade" };

export default async function SignUpPage({
	searchParams,
}: {
	searchParams: Promise<{ next?: string }>;
}) {
	const params = await searchParams;
	return (
		<main className="auth-page">
			<div className="auth-brand">
				<span className="brand-mark">T</span>TrustTrade
			</div>
			<section className="auth-card">
				<p className="section-kicker">Get started</p>
				<h1>Create your account</h1>
				<p className="auth-intro">
					Use one account to create a deal or join one someone shares with you.
				</p>
				<AuthForm mode="sign-up" nextPath={params.next} />
				<p className="auth-switch">
					Already have an account?{" "}
					<Link
						href={
							params.next
								? `/sign-in?next=${encodeURIComponent(params.next)}`
								: "/sign-in"
						}
					>
						Sign in
					</Link>
				</p>
			</section>
			<p className="auth-footnote">
				Use an email you can access to accept deal invitations.
			</p>
		</main>
	);
}
