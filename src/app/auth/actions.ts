"use server";

import { redirect } from "next/navigation";
import { isSafeLocalPath, requireUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export type AuthActionState = {
	error?: string;
	success?: string;
};

export async function signInAction(
	_previousState: AuthActionState,
	formData: FormData,
): Promise<AuthActionState> {
	const email = readText(formData, "email").toLowerCase();
	const password = readText(formData, "password");
	const nextPath = readText(formData, "next");
	if (!email || !password) return { error: "Enter your email and password." };

	const supabase = await createClient();
	const { error } = await supabase.auth.signInWithPassword({ email, password });
	if (error)
		return {
			error: "We couldn't sign you in. Check your details and try again.",
		};
	redirect(isSafeLocalPath(nextPath) ? nextPath : "/dashboard");
}

export async function signUpAction(
	_previousState: AuthActionState,
	formData: FormData,
): Promise<AuthActionState> {
	const displayName = readText(formData, "displayName");
	const email = readText(formData, "email").toLowerCase();
	const password = readText(formData, "password");
	const nextPath = readText(formData, "next");
	if (displayName.length < 2 || displayName.length > 100) {
		return { error: "Enter a name between 2 and 100 characters." };
	}
	if (!/^\S+@\S+\.\S+$/.test(email))
		return { error: "Enter a valid email address." };
	if (password.length < 8)
		return { error: "Use a password with at least 8 characters." };

	const supabase = await createClient();
	const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
	const { data, error } = await supabase.auth.signUp({
		email,
		password,
		options: {
			data: { display_name: displayName },
			emailRedirectTo: `${siteUrl}/auth/callback?next=${encodeURIComponent(isSafeLocalPath(nextPath) ? nextPath : "/dashboard")}`,
		},
	});
	if (error)
		return {
			error: "We couldn't create the account. Check the details and try again.",
		};
	if (data.session)
		redirect(isSafeLocalPath(nextPath) ? nextPath : "/dashboard");
	return { success: "Check your email for a confirmation link, then sign in." };
}

export async function signOutAction() {
	const supabase = await createClient();
	await supabase.auth.signOut();
	redirect("/");
}

export async function updateDisplayNameAction(
	_previousState: AuthActionState,
	formData: FormData,
): Promise<AuthActionState> {
	const displayName = readText(formData, "displayName");
	if (displayName.length < 2 || displayName.length > 100) {
		return { error: "Enter a name between 2 and 100 characters." };
	}
	const { userId } = await requireUser("/profile");
	const supabase = await createClient();
	const { error } = await supabase
		.from("profiles")
		.update({
			display_name: displayName,
			updated_at: new Date().toISOString(),
		})
		.eq("id", userId);
	if (error) return { error: "We couldn't save your name. Try again." };
	return { success: "Your name was saved." };
}

export async function requestPasswordResetAction(
	_previousState: AuthActionState,
	formData: FormData,
): Promise<AuthActionState> {
	const email = readText(formData, "email").toLowerCase();
	if (!/^\S+@\S+\.\S+$/.test(email))
		return { error: "Enter a valid email address." };
	const supabase = await createClient();
	const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
	// The result is ignored on purpose: the same message for every email means
	// this page never reveals who has an account.
	await supabase.auth.resetPasswordForEmail(email, {
		redirectTo: `${siteUrl}/auth/callback?next=/reset-password`,
	});
	return {
		success: "If an account exists for that email, we sent a reset link.",
	};
}

export async function updatePasswordAction(
	_previousState: AuthActionState,
	formData: FormData,
): Promise<AuthActionState> {
	const password = readText(formData, "password");
	if (password.length < 8 || password.length > 72)
		return { error: "Use a password with 8 to 72 characters." };
	await requireUser("/reset-password");
	const supabase = await createClient();
	const { error } = await supabase.auth.updateUser({ password });
	if (error)
		return {
			error:
				"We couldn't change your password. Use a different password and try again.",
		};
	redirect("/dashboard?notice=password-changed");
}

function readText(formData: FormData, key: string): string {
	const value = formData.get(key);
	return typeof value === "string" ? value.trim() : "";
}
