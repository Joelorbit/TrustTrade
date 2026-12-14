// TT-05 works in this file. See docs/tasks/TT-05.md.
// The deal page already shows this to the deal's creator while the invitation
// waits for an answer. Until TT-05 is done it shows nothing.

export function InviteExpiry({ expiresAt }: { expiresAt: string | null }) {
	if (!expiresAt) return null;
	return null;
}
