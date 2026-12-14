import { formatDate, formatEtb } from "@/features/deals/domain/presentation";

// One labelled value in a terms grid, and a whole set of terms read from a
// saved terms version (JSON). Used by the deal page and the terms history.

export function Term({ label, value }: { label: string; value: string }) {
	return (
		<div className="term-cell">
			<span>{label}</span>
			<strong>{value}</strong>
		</div>
	);
}

export function PendingTerms({ terms }: { terms: unknown }) {
	const title = jsonString(terms, "title") ?? "—";
	const amountMinor = jsonNumber(terms, "amount_minor");
	const currency = jsonString(terms, "currency") ?? "ETB";
	return (
		<div className="terms-grid proposed-terms-grid">
			<Term label="Item or service" value={title} />
			<Term
				label="Agreed amount"
				value={amountMinor === null ? "—" : formatEtb(amountMinor, currency)}
			/>
			<Term
				label="Description"
				value={jsonString(terms, "description") || "No additional description"}
			/>
			<Term
				label="Delivery or handover"
				value={jsonString(terms, "delivery_terms") ?? "—"}
			/>
			<Term
				label="Target date"
				value={formatDate(jsonString(terms, "deadline_at"))}
			/>
		</div>
	);
}

function jsonString(value: unknown, key: string): string | null {
	if (typeof value !== "object" || value === null || !(key in value))
		return null;
	const item = (value as Record<string, unknown>)[key];
	return typeof item === "string" ? item : null;
}

function jsonNumber(value: unknown, key: string): number | null {
	if (typeof value !== "object" || value === null || !(key in value))
		return null;
	const item = (value as Record<string, unknown>)[key];
	return typeof item === "number" ? item : null;
}
