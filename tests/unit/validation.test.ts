import { describe, expect, it } from "vitest";
import {
	extensionForMime,
	isAllowedEvidenceFile,
	isUuid,
	isValidRequestKey,
	MAX_EVIDENCE_BYTES,
	parseDeadline,
	parseEtbAmount,
	readText,
} from "@/features/deals/server/validation";

describe("readText", () => {
	it("returns trimmed text and ignores missing or file fields", () => {
		const form = new FormData();
		form.set("title", "  Phone repair  ");
		form.set("file", new File(["x"], "x.txt"));
		expect(readText(form, "title")).toBe("Phone repair");
		expect(readText(form, "missing")).toBe("");
		expect(readText(form, "file")).toBe("");
	});
});

describe("isValidRequestKey", () => {
	it("accepts generated UUIDs and rejects short or unsafe keys", () => {
		expect(isValidRequestKey(crypto.randomUUID())).toBe(true);
		expect(isValidRequestKey("short")).toBe(false);
		expect(isValidRequestKey("has spaces in the key!!")).toBe(false);
	});
});

describe("parseEtbAmount", () => {
	it("converts birr to integer minor units", () => {
		expect(parseEtbAmount("850")).toBe(85_000);
		expect(parseEtbAmount("850.5")).toBe(85_050);
		expect(parseEtbAmount("0.01")).toBe(1);
	});

	it("rejects zero, negative, malformed, and over-precise amounts", () => {
		for (const value of ["0", "-5", "abc", "1.234", "", "1e5"]) {
			expect(parseEtbAmount(value)).toBeNull();
		}
	});
});

describe("parseDeadline", () => {
	const now = new Date("2026-12-13T09:00:00Z");

	it("treats an empty field as no deadline", () => {
		expect(parseDeadline("", now)).toBeNull();
	});

	it("uses the end of the chosen day in Addis Ababa", () => {
		const deadline = parseDeadline("2026-12-20", now);
		expect(deadline).toBeInstanceOf(Date);
		expect((deadline as Date).toISOString()).toBe("2026-12-20T20:59:59.000Z");
	});

	it("rejects past and malformed dates", () => {
		expect(parseDeadline("2026-12-01", now)).toBe("invalid");
		expect(parseDeadline("next week", now)).toBe("invalid");
		expect(parseDeadline("2026-02-30x", now)).toBe("invalid");
	});
});

describe("isUuid", () => {
	it("accepts UUIDs only", () => {
		expect(isUuid(crypto.randomUUID())).toBe(true);
		expect(isUuid("not-a-uuid")).toBe(false);
	});
});

describe("evidence files", () => {
	const pngHeader = [137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 0];

	it("maps only the allowed MIME types to extensions", () => {
		expect(extensionForMime("image/png")).toBe("png");
		expect(extensionForMime("application/pdf")).toBe("pdf");
		expect(extensionForMime("text/plain")).toBeNull();
	});

	it("accepts files whose first bytes match their type", async () => {
		const png = new File([new Uint8Array(pngHeader)], "proof.png", {
			type: "image/png",
		});
		const pdf = new File(["%PDF-1.7 demo"], "proof.pdf", {
			type: "application/pdf",
		});
		expect(await isAllowedEvidenceFile(png)).toBe(true);
		expect(await isAllowedEvidenceFile(pdf)).toBe(true);
	});

	it("rejects renamed, empty, oversized, and unsupported files", async () => {
		const fakePng = new File(["%PDF-1.7"], "fake.png", { type: "image/png" });
		const empty = new File([], "empty.png", { type: "image/png" });
		const tooLarge = new File(
			[new Uint8Array(MAX_EVIDENCE_BYTES + 1)],
			"big.pdf",
			{ type: "application/pdf" },
		);
		const text = new File(["hello"], "note.txt", { type: "text/plain" });
		for (const file of [fakePng, empty, tooLarge, text]) {
			expect(await isAllowedEvidenceFile(file)).toBe(false);
		}
	});
});
