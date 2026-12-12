import { type NextRequest, NextResponse } from "next/server";
import { isSafeLocalPath } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
	const code = request.nextUrl.searchParams.get("code");
	const next = request.nextUrl.searchParams.get("next");
	if (!code)
		return NextResponse.redirect(
			new URL("/sign-in?error=confirmation", request.url),
		);

	const supabase = await createClient();
	const { error } = await supabase.auth.exchangeCodeForSession(code);
	if (error)
		return NextResponse.redirect(
			new URL("/sign-in?error=confirmation", request.url),
		);
	return NextResponse.redirect(
		new URL(isSafeLocalPath(next) ? next : "/dashboard", request.url),
	);
}
