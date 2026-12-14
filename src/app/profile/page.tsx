import { AppFooter, AppHeader } from "@/features/app/app-header";
import { ProfileForm } from "@/features/auth/account-forms";
import { isAdminClaims, requireUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const metadata = { title: "Profile · TrustTrade" };

export default async function ProfilePage() {
	const { userId, claims } = await requireUser("/profile");
	const supabase = await createClient();
	const { data: profile } = await supabase
		.from("profiles")
		.select("display_name")
		.eq("id", userId)
		.single();
	const email =
		typeof claims.email === "string" ? claims.email : "Signed-in user";

	return (
		<div className="app-shell">
			<AppHeader email={email} isAdmin={isAdminClaims(claims)} />
			<main className="app-main">
				<section className="dashboard-heading">
					<div>
						<p className="section-kicker">Your account</p>
						<h1>Profile</h1>
						<p className="page-intro">
							Your name is shown to the other person in each of your deals.
						</p>
					</div>
				</section>
				<section className="content-panel">
					<div className="panel-heading">
						<div>
							<h2>Account details</h2>
							<p>Signed in as {email}</p>
						</div>
					</div>
					<ProfileForm displayName={profile?.display_name ?? ""} />
				</section>
			</main>
			<AppFooter />
		</div>
	);
}
