import { NewPasswordForm } from "@/features/auth/account-forms";
import { requireUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Choose a new password · TrustTrade" };

export default async function ResetPasswordPage() {
	// The reset email link signs the user in through /auth/callback first.
	await requireUser("/reset-password");
	return (
		<main className="auth-page">
			<div className="auth-brand">
				<span className="brand-mark">T</span>TrustTrade
			</div>
			<section className="auth-card">
				<p className="section-kicker">Almost done</p>
				<h1>Choose a new password</h1>
				<p className="auth-intro">Use at least 8 characters.</p>
				<NewPasswordForm />
			</section>
		</main>
	);
}
