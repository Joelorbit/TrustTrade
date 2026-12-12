import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function getVerifiedClaims() {
	const supabase = await createClient();
	const { data, error } = await supabase.auth.getClaims();
	if (error || !data?.claims?.sub) return null;
	return data.claims;
}

export async function requireUser(next = "/dashboard") {
	const claims = await getVerifiedClaims();
	if (!claims?.sub) {
		const safeNext =
			next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
		redirect(`/sign-in?next=${encodeURIComponent(safeNext)}`);
	}
	return { userId: claims.sub, claims };
}

export async function requireAdmin(next = "/admin/disputes") {
	const session = await requireUser(next);
	if (!isAdminClaims(session.claims)) {
		redirect("/dashboard?error=admin");
	}
	return session;
}

export function isAdminClaims(claims: Record<string, unknown>): boolean {
	const appMetadata = claims.app_metadata;
	return (
		typeof appMetadata === "object" &&
		appMetadata !== null &&
		"role" in appMetadata &&
		appMetadata.role === "admin"
	);
}

export function isSafeLocalPath(
	value: string | null | undefined,
): value is string {
	return Boolean(
		value?.startsWith("/") && !value.startsWith("//") && !value.includes("\\"),
	);
}
