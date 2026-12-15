import { describe, expect, it } from "vitest";
import { formatFileSize } from "@/features/deals/domain/file-size";

describe("formatFileSize", () => {
	it("shows small files in bytes", () => {
		expect(formatFileSize(512)).toBe("512 B");
	});

	it("shows files in kilobytes", () => {
		expect(formatFileSize(1536)).toBe("1.5 KB");
	});

	it("shows files in megabytes", () => {
		expect(formatFileSize(5 * 1024 * 1024)).toBe("5.0 MB");
	});
});
