// Shared input checks for deal server actions. This module has no "use server"
// directive on purpose: every export of a "use server" file becomes a public
// server action, and these helpers must stay internal.

/** Maximum evidence upload size, matching the private storage bucket limit. */
export const MAX_EVIDENCE_BYTES = 5 * 1024 * 1024;

/** How long a new private invitation link stays valid. */
export const INVITE_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000;

const evidenceExtensions: Record<string, string> = {
	"image/jpeg": "jpg",
	"image/png": "png",
	"image/webp": "webp",
	"application/pdf": "pdf",
};

/** Reads a trimmed text field; missing or file fields become "". */
export function readText(formData: FormData, key: string): string {
	const value = formData.get(key);
	return typeof value === "string" ? value.trim() : "";
}

/** Accepts the per-submission idempotency keys the forms generate. */
export function isValidRequestKey(value: string): boolean {
	return /^[A-Za-z0-9_-]{16,100}$/.test(value);
}

/** Converts "850" or "850.50" to integer minor units (85000 or 85050). */
export function parseEtbAmount(value: string): number | null {
	if (!/^\d{1,12}(?:\.\d{1,2})?$/.test(value)) return null;
	const minor = Math.round(Number(value) * 100);
	return Number.isSafeInteger(minor) && minor > 0 ? minor : null;
}

/**
 * Converts a "YYYY-MM-DD" date input to the end of that day in Addis Ababa.
 * Returns null for an empty field and "invalid" for an unparsable or past date.
 */
export function parseDeadline(
	value: string,
	now: Date = new Date(),
): Date | null | "invalid" {
	if (!value) return null;
	if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return "invalid";
	const deadline = new Date(`${value}T23:59:59+03:00`);
	if (!Number.isFinite(deadline.getTime()) || deadline <= now) return "invalid";
	return deadline;
}

export function isUuid(value: string): boolean {
	return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
		value,
	);
}

/** File extension for an allowed evidence MIME type, or null if not allowed. */
export function extensionForMime(mime: string): string | null {
	return evidenceExtensions[mime] ?? null;
}

/**
 * Checks size, MIME type, and the file's first bytes, so a renamed file
 * cannot pass as an image or PDF.
 */
export async function isAllowedEvidenceFile(file: File): Promise<boolean> {
	if (
		file.size <= 0 ||
		file.size > MAX_EVIDENCE_BYTES ||
		extensionForMime(file.type) === null
	)
		return false;
	const header = new Uint8Array(await file.slice(0, 12).arrayBuffer());
	if (file.type === "image/jpeg")
		return header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
	if (file.type === "image/png")
		return header.slice(0, 8).join(",") === "137,80,78,71,13,10,26,10";
	if (file.type === "image/webp") {
		return (
			String.fromCharCode(...header.slice(0, 4)) === "RIFF" &&
			String.fromCharCode(...header.slice(8, 12)) === "WEBP"
		);
	}
	if (file.type === "application/pdf")
		return String.fromCharCode(...header.slice(0, 5)) === "%PDF-";
	return false;
}
