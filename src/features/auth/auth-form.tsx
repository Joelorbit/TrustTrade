"use client";

import Link from "next/link";
import { useActionState } from "react";
import {
	type AuthActionState,
	signInAction,
	signUpAction,
} from "@/app/auth/actions";

const initialState: AuthActionState = {};

export function AuthForm({
	mode,
	nextPath,
}: {
	mode: "sign-in" | "sign-up";
	nextPath?: string;
}) {
	const action = mode === "sign-in" ? signInAction : signUpAction;
	const [state, formAction, pending] = useActionState(action, initialState);

	return (
		<form action={formAction} className="form-stack">
			<input type="hidden" name="next" value={nextPath ?? "/dashboard"} />
			{mode === "sign-up" && (
				<label className="field-label">
					Your name
					<input
						name="displayName"
						autoComplete="name"
						maxLength={100}
						required
					/>
				</label>
			)}
			<label className="field-label">
				Email address
				<input
					name="email"
					type="email"
					autoComplete="email"
					maxLength={254}
					required
				/>
			</label>
			<label className="field-label">
				Password
				<input
					name="password"
					type="password"
					autoComplete={
						mode === "sign-in" ? "current-password" : "new-password"
					}
					minLength={8}
					maxLength={72}
					required
				/>
			</label>
			{state.error && (
				<p className="notice notice-error" role="alert">
					{state.error}
				</p>
			)}
			{state.success && (
				<p className="notice notice-success" role="status">
					{state.success}
				</p>
			)}
			<button
				className="button button-primary form-submit"
				type="submit"
				disabled={pending}
			>
				{pending
					? "Please wait…"
					: mode === "sign-in"
						? "Sign in"
						: "Create account"}
			</button>
			{mode === "sign-up" && (
				<p className="form-hint">
					By creating an account, you agree to use TrustTrade only for lawful
					transactions.
				</p>
			)}
		</form>
	);
}

export function AccountLinks() {
	return <Link href="/sign-in">Sign in</Link>;
}
