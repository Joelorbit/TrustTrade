"use client";

import { useActionState } from "react";
import {
	type AuthActionState,
	requestPasswordResetAction,
	updateDisplayNameAction,
	updatePasswordAction,
} from "@/app/auth/actions";

const initialState: AuthActionState = {};

function Messages({ state }: { state: AuthActionState }) {
	return (
		<>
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
		</>
	);
}

export function ProfileForm({ displayName }: { displayName: string }) {
	const [state, formAction, pending] = useActionState(
		updateDisplayNameAction,
		initialState,
	);
	return (
		<form action={formAction} className="form-stack">
			<label className="field-label">
				Display name
				<input
					name="displayName"
					autoComplete="name"
					defaultValue={displayName}
					minLength={2}
					maxLength={100}
					required
				/>
			</label>
			<Messages state={state} />
			<button
				className="button button-primary form-submit"
				type="submit"
				disabled={pending}
			>
				{pending ? "Saving…" : "Save name"}
			</button>
		</form>
	);
}

export function ForgotPasswordForm() {
	const [state, formAction, pending] = useActionState(
		requestPasswordResetAction,
		initialState,
	);
	return (
		<form action={formAction} className="form-stack">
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
			<Messages state={state} />
			<button
				className="button button-primary form-submit"
				type="submit"
				disabled={pending}
			>
				{pending ? "Please wait…" : "Send reset link"}
			</button>
		</form>
	);
}

export function NewPasswordForm() {
	const [state, formAction, pending] = useActionState(
		updatePasswordAction,
		initialState,
	);
	return (
		<form action={formAction} className="form-stack">
			<label className="field-label">
				New password
				<input
					name="password"
					type="password"
					autoComplete="new-password"
					minLength={8}
					maxLength={72}
					required
				/>
			</label>
			<Messages state={state} />
			<button
				className="button button-primary form-submit"
				type="submit"
				disabled={pending}
			>
				{pending ? "Saving…" : "Set new password"}
			</button>
		</form>
	);
}
