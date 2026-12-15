/**
 * 512 → "512 B", 1536 → "1.5 KB", 5242880 → "5.0 MB".
 */
export function formatFileSize(bytes: number): string {
	if (bytes < 1024) return `${bytes} B`;

	if (bytes < 1024 * 1024) {
		return `${(bytes / 1024).toFixed(1)} KB`;
	}

	return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
