"use client";

import { useState } from "react";

export function CopyLinkButton({ value }: { value: string }) {
	const [copied, setCopied] = useState(false);
	async function copy() {
		await navigator.clipboard.writeText(value);
		setCopied(true);
		window.setTimeout(() => setCopied(false), 1800);
	}
	return (
		<button
			className="button button-secondary button-small"
			type="button"
			onClick={copy}
		>
			{copied ? "Copied" : "Copy link"}
		</button>
	);
}
