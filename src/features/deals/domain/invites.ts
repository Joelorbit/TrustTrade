import { createHash } from "node:crypto";

export function hashInviteToken(token: string): string {
	return createHash("sha256").update(token).digest("hex");
}

export function isInviteToken(token: string): boolean {
	return /^[A-Za-z0-9_-]{43}$/.test(token);
}
