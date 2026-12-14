import Link from "next/link";
import { ForgotPasswordForm } from "@/features/auth/account-forms";

export const metadata = { title: "Reset your password · TrustTrade" };

export default function ForgotPasswordPage() {
	return (
		<main className="auth-page">
			<div className="auth-brand">
				<span className="brand-mark">T</span>TrustTrade
			</div>
			<section className="auth-card">
				<p className="section-kicker">Forgot your password?</p>
				<h1>Reset your password</h1>
				<p className="auth-intro">
					Enter your email and we will send you a link to choose a new password.
				</p>
				<ForgotPasswordForm />
				<p className="auth-switch">
					Remembered it? <Link href="/sign-in">Sign in</Link>
				</p>
			</section>
		</main>
	);
}
