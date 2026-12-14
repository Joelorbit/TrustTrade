import { createClient } from "@/lib/supabase/server";

export async function getMyDeals() {
	const supabase = await createClient();
	const { error: expiryError } = await supabase.rpc(
		"expire_my_deal_invitations",
	);
	if (expiryError) throw new Error("Unable to refresh invitation statuses.");
	const { data, error } = await supabase
		.from("deals")
		.select(
			"id, title, amount_minor, currency, status, deadline_at, updated_at",
		)
		.order("updated_at", { ascending: false });
	if (error) throw new Error("Unable to load deals.");
	return data;
}

export async function getDealDetails(dealId: string) {
	const supabase = await createClient();
	const [
		dealResult,
		participantsResult,
		eventsResult,
		evidenceResult,
		disputesResult,
		termsResult,
		ledgerResult,
	] = await Promise.all([
		supabase.from("deals").select("*").eq("id", dealId).maybeSingle(),
		supabase.from("deal_participants").select("*").eq("deal_id", dealId),
		supabase
			.from("deal_events")
			.select("*")
			.eq("deal_id", dealId)
			.order("created_at", { ascending: false }),
		supabase
			.from("evidence_items")
			.select("*")
			.eq("deal_id", dealId)
			.order("created_at", { ascending: false }),
		supabase
			.from("disputes")
			.select("*")
			.eq("deal_id", dealId)
			.order("opened_at", { ascending: false }),
		supabase
			.from("deal_terms_versions")
			.select("*")
			.eq("deal_id", dealId)
			.order("version", { ascending: false }),
		supabase
			.from("simulated_ledger_entries")
			.select("*")
			.eq("deal_id", dealId)
			.order("created_at", { ascending: true }),
	]);

	if (dealResult.error || !dealResult.data) return null;
	if (
		participantsResult.error ||
		eventsResult.error ||
		evidenceResult.error ||
		disputesResult.error ||
		termsResult.error ||
		ledgerResult.error
	) {
		throw new Error("Unable to load the deal timeline.");
	}

	const evidence = await Promise.all(
		(evidenceResult.data ?? []).map(async (item) => {
			if (!item.storage_path) return { ...item, signedUrl: null };
			const { data } = await supabase.storage
				.from("deal-evidence")
				.createSignedUrl(item.storage_path, 60);
			return { ...item, signedUrl: data?.signedUrl ?? null };
		}),
	);

	return {
		deal: dealResult.data,
		participants: participantsResult.data ?? [],
		events: eventsResult.data ?? [],
		evidence,
		disputes: disputesResult.data ?? [],
		terms: termsResult.data ?? [],
		ledger: ledgerResult.data ?? [],
	};
}

export async function getOpenDisputes() {
	const supabase = await createClient();
	const { data: disputes, error } = await supabase
		.from("disputes")
		.select("*")
		.eq("status", "open")
		.order("opened_at", { ascending: true });
	if (error) throw new Error("Unable to load disputes.");
	const dealIds = [
		...new Set((disputes ?? []).map((dispute) => dispute.deal_id)),
	];
	if (dealIds.length === 0) return [];
	const { data: deals, error: dealError } = await supabase
		.from("deals")
		.select("id, title, amount_minor, currency, status, created_at")
		.in("id", dealIds);
	if (dealError) throw new Error("Unable to load dispute deals.");
	const byId = new Map((deals ?? []).map((deal) => [deal.id, deal]));
	return (disputes ?? []).map((dispute) => ({
		...dispute,
		deal: byId.get(dispute.deal_id) ?? null,
	}));
}

/** Everything the deal page loads for one deal. */
export type DealDetails = NonNullable<
	Awaited<ReturnType<typeof getDealDetails>>
>;
