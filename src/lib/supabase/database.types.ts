import type {
	DealStatus,
	PartyRole,
} from "@/features/deals/domain/deal-lifecycle";

export type Json =
	| string
	| number
	| boolean
	| null
	| { [key: string]: Json | undefined }
	| Json[];

type Table<Row, Insert = Partial<Row>, Update = Partial<Insert>> = {
	Row: Row;
	Insert: Insert;
	Update: Update;
	Relationships: [];
};

type Rpc<Args, Returns> = { Args: Args; Returns: Returns };

export interface Database {
	public: {
		Tables: {
			profiles: Table<
				{
					id: string;
					display_name: string;
					created_at: string;
					updated_at: string;
				},
				{ id: string; display_name?: string },
				{ display_name?: string; updated_at?: string }
			>;
			deals: Table<{
				id: string;
				created_by: string;
				title: string;
				description: string;
				amount_minor: number;
				currency: string;
				delivery_terms: string;
				deadline_at: string | null;
				status: DealStatus;
				terms_version: number;
				invite_token_hash: string | null;
				invite_expires_at: string | null;
				terms_change_from_status: DealStatus | null;
				terms_change_pending_version: number | null;
				disputed_from_status: DealStatus | null;
				pending_payment_evidence_id: string | null;
				created_at: string;
				updated_at: string;
			}>;
			deal_participants: Table<{
				deal_id: string;
				user_id: string;
				role: PartyRole;
				is_creator: boolean;
				accepted_terms_version: number | null;
				joined_at: string;
			}>;
			deal_terms_versions: Table<{
				id: string;
				deal_id: string;
				version: number;
				terms: Json;
				created_by: string;
				created_at: string;
			}>;
			deal_events: Table<{
				id: string;
				deal_id: string;
				actor_id: string | null;
				event_type: string;
				details: Json;
				idempotency_key: string;
				created_at: string;
			}>;
			simulated_ledger_entries: Table<{
				id: string;
				deal_id: string;
				event_id: string;
				entry_type: string;
				amount_minor: number;
				currency: string;
				simulation_only: true;
				created_at: string;
			}>;
			evidence_items: Table<{
				id: string;
				deal_id: string;
				submitted_by: string;
				evidence_type: "payment" | "delivery" | "dispute";
				storage_path: string | null;
				note: string;
				created_at: string;
			}>;
			disputes: Table<{
				id: string;
				deal_id: string;
				opened_by: string;
				reason: string;
				resolution: string | null;
				resolved_by: string | null;
				opened_at: string;
				resolved_at: string | null;
				status: "open" | "resolved";
				resolution_outcome: "complete" | "cancel" | "resume_delivery" | null;
			}>;
			idempotency_requests: Table<{
				actor_id: string;
				operation: string;
				idempotency_key: string;
				result_id: string | null;
				created_at: string;
			}>;
		};
		Views: Record<string, never>;
		Functions: {
			create_deal: Rpc<
				{
					p_title: string;
					p_description: string;
					p_amount_minor: number;
					p_currency: string;
					p_delivery_terms: string;
					p_deadline_at: string | null;
					p_creator_role: PartyRole;
					p_invite_token_hash: string;
					p_invite_expires_at: string;
					p_idempotency_key: string;
				},
				string
			>;
			preview_deal_invite: Rpc<
				{ p_invite_token_hash: string },
				{
					deal_id: string;
					title: string;
					description: string;
					amount_minor: number;
					currency: string;
					delivery_terms: string;
					deadline_at: string | null;
					creator_name: string;
					creator_role: PartyRole;
				}[]
			>;
			respond_to_deal_invite: Rpc<
				{
					p_invite_token_hash: string;
					p_accept: boolean;
					p_idempotency_key: string;
				},
				string
			>;
			revoke_deal_invitation: Rpc<
				{ p_deal_id: string; p_idempotency_key: string },
				DealStatus
			>;
			regenerate_deal_invitation: Rpc<
				{
					p_deal_id: string;
					p_invite_token_hash: string;
					p_invite_expires_at: string;
					p_idempotency_key: string;
				},
				string
			>;
			expire_my_deal_invitations: Rpc<Record<string, never>, number>;
			propose_terms_revision: Rpc<
				{ p_deal_id: string; p_terms: Json; p_idempotency_key: string },
				number
			>;
			respond_to_terms_revision: Rpc<
				{ p_deal_id: string; p_accept: boolean; p_idempotency_key: string },
				DealStatus
			>;
			add_deal_evidence: Rpc<
				{
					p_deal_id: string;
					p_evidence_type: "payment" | "delivery" | "dispute";
					p_storage_path: string | null;
					p_note: string;
					p_idempotency_key: string;
				},
				string
			>;
			submit_payment_evidence: Rpc<
				{ p_deal_id: string; p_evidence_id: string; p_idempotency_key: string },
				DealStatus
			>;
			review_payment_evidence: Rpc<
				{
					p_deal_id: string;
					p_evidence_id: string;
					p_received: boolean;
					p_idempotency_key: string;
				},
				DealStatus
			>;
			mark_delivery_sent: Rpc<
				{ p_deal_id: string; p_idempotency_key: string },
				DealStatus
			>;
			confirm_deal_delivery: Rpc<
				{ p_deal_id: string; p_idempotency_key: string },
				DealStatus
			>;
			open_deal_dispute: Rpc<
				{ p_deal_id: string; p_reason: string; p_idempotency_key: string },
				string
			>;
			resolve_deal_dispute: Rpc<
				{
					p_deal_id: string;
					p_outcome: "complete" | "cancel" | "resume_delivery";
					p_resolution: string;
					p_idempotency_key: string;
				},
				DealStatus
			>;
			is_deal_participant: Rpc<{ target_deal_id: string }, boolean>;
			is_trusttrade_admin: Rpc<Record<string, never>, boolean>;
			is_deal_participant_path: Rpc<{ object_path: string }, boolean>;
		};
		Enums: {
			deal_status: DealStatus;
			deal_party_role: PartyRole;
		};
		CompositeTypes: Record<string, never>;
	};
}
