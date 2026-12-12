import Link from "next/link";
import { signOutAction } from "@/app/auth/actions";

export function AppHeader({
	email,
	isAdmin = false,
}: {
	email: string;
	isAdmin?: boolean;
}) {
	return (
		<header className="app-header">
			<div className="app-header-inner">
				<Link className="brand" href="/dashboard">
					<span className="brand-mark" aria-hidden="true">
						T
					</span>
					<span>TrustTrade</span>
				</Link>
				<nav className="app-nav" aria-label="Account navigation">
					<Link href="/dashboard">My deals</Link>
					<Link href="/deals/new">Create a deal</Link>
					{isAdmin && <Link href="/admin/disputes">Dispute review</Link>}
				</nav>
				<div className="account-menu">
					<span className="account-email">{email}</span>
					<form action={signOutAction}>
						<button className="quiet-button" type="submit">
							Sign out
						</button>
					</form>
				</div>
			</div>
		</header>
	);
}

export function AppFooter() {
	return (
		<footer className="app-footer">
			<span>TrustTrade</span>
			<span>Simulated payment record · No funds are held or transferred</span>
		</footer>
	);
}
