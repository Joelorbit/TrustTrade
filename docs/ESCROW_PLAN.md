# Plan: real escrow that protects both buyer and seller

Status: **planned, to build on 2026-12-16.** It runs in **test mode** (fake money) for the class demo. This page also says how it should work with real money.

## The problem

TrustTrade records deals, but it never holds money. If a seller takes the buyer's money and never ships, the record proves what happened, but it can't get the money back. A first-time scammer loses nothing.

## The fix: TrustTrade holds the money in the middle

```mermaid
sequenceDiagram
    participant B as Buyer
    participant T as TrustTrade
    participant P as Payment provider (Chapa)
    participant S as Seller
    B->>T: Accept the deal
    T->>P: Create a checkout for the deal amount
    B->>P: Pay (telebirr, card, or bank)
    P->>T: Webhook: payment succeeded
    T->>T: Verify with the provider, then mark the money as held
    T-->>S: "Money secured: ship now"
    S->>T: Add delivery proof, mark as sent
    B->>T: Item received
    T->>P: Transfer the amount to the seller's bank account
    P-->>S: Money arrives
```

| What could go wrong                   | What happens                                                                                | Who is safe |
| ------------------------------------- | ------------------------------------------------------------------------------------------- | ----------- |
| The seller never ships                | The buyer opens a dispute; the administrator refunds the buyer                              | Buyer       |
| The buyer never pays                  | The seller never ships, because "Money secured" never appears                               | Seller      |
| The buyer falsely says "not received" | The seller's delivery proof goes to the administrator, who releases the money to the seller | Seller      |
| The buyer goes silent                 | The money is released to the seller automatically 3 days after delivery is marked as sent   | Seller      |
| Someone fakes a payment               | Impossible: only the provider's verified webhook marks money as held                        | Both        |

This protects people on their **first** deal, because it doesn't depend on reputation.

## Which provider

| Provider                                     | Use                                                                                                                                                      |
| -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Chapa](https://developer.chapa.co)          | **The demo, in test mode.** Checkout, verify, transfers (payouts), and refunds.                                                                          |
| [Arifpay](https://arifpay.net) (ArifGateway) | The alternative for real money. It owns jami.bio and processes its payments.                                                                             |
| jami.bio                                     | A tipping page for creators, not an escrow. We don't use it directly; it shows that ArifGateway can take Ethiopian payments and settle to bank accounts. |

The code talks to providers through one small interface, so changing from Chapa to Arifpay means writing one new file, not changing the deal logic:

```ts
interface PaymentProvider {
	createCheckout(input: {
		dealId: string;
		amountMinor: number;
		buyerEmail: string;
		returnUrl: string;
	}): Promise<{ checkoutUrl: string; reference: string }>;
	verifyPayment(
		reference: string,
	): Promise<{ paid: boolean; amountMinor: number }>;
	payout(input: {
		reference: string;
		amountMinor: number;
		bankCode: string;
		accountNumber: string;
		accountName: string;
	}): Promise<{ transferId: string }>;
	refund(input: {
		reference: string;
		amountMinor: number;
		reason: string;
	}): Promise<{ refundId: string }>;
}
```

## What changes in the app

**Database** (one new migration):

- Table `escrow_payments`:
  - `deal_id`;
  - `provider`;
  - `provider_reference`, which is unique;
  - `amount_minor` and `currency`;
  - `status`: `pending`, `held`, `released`, `refunded` or `failed`;
  - the time of each status change.
- Table `seller_payout_accounts`: the bank code, the account number and the account name. Only the owner can read their own row.
- New functions, run only by the server with the service role:
  - `mark_escrow_held`;
  - `release_escrow`;
  - `refund_escrow`.

  Each one checks the current status, so a webhook that arrives twice does nothing the second time.
- The deal steps change:
  - **Payment:** `awaiting_payment_evidence` → `payment_review` becomes "awaiting payment" → "money held".
  - **Completion:** completing a deal releases the money.
  - **Disputes:** in `resolve_deal_dispute`, `complete` releases the money and `cancel` refunds it.
- `simulated_ledger_entries` stays for the old simulated deals. The escrow rows are the new source of truth.

**Server:**

- `src/features/payments/provider.ts`: the interface above.
- `src/features/payments/chapa.ts`: the Chapa implementation:
  - `POST /v1/transaction/initialize`;
  - `GET /v1/transaction/verify/<tx_ref>`;
  - `POST /v1/transfers`;
  - `POST /v1/refund/<tx_ref>`.
- `src/app/api/payments/webhook/route.ts`: checks the webhook signature, then calls `verifyPayment` before marking anything as held. It never trusts the webhook body alone.
- A daily cron job (Vercel Cron) releases the money for deals where delivery was marked as sent more than 3 days ago and nobody opened a dispute.
- New secrets:
  - `CHAPA_SECRET_KEY` (test key, `CHASECK_TEST-…`);
  - `CHAPA_WEBHOOK_SECRET`;
  - `SUPABASE_SERVICE_ROLE_KEY`.

  They're kept on the server only (Vercel environment variables), never `NEXT_PUBLIC_`.

**Screens:**

- **Buyer:** a **Pay securely** button replaces the "payment reference" form.
- **Seller:**
  - sees "✅ Money secured: you can ship now";
  - adds a payout bank account on the profile page.
- **Administrator:** sees each disputed deal's money status, and the outcome buttons say "Release to seller" or "Refund buyer".
- **Every payment screen** in test mode shows "Test mode: no real money".

**Tests:**

- unit tests for the Chapa client, with a mocked `fetch`;
- integration tests for the escrow functions, including the case where the same webhook arrives twice;
- one full test-mode deal on the live site.

## Teammates' tasks

No teammate's task changes. TT-06 (the file size check) still applies, because sellers still upload delivery proof.

## Before real money (not for the class)

- **A licence:** holding other people's money needs a licence from the National Bank of Ethiopia as a payment instrument issuer or operator. The other option is a written escrow agreement with a licensed partner (Chapa, Arifpay, or a bank) that holds the funds.
- **Live keys:** the provider's business verification (KYC) for TrustTrade, and live API keys.
- **Fees:** decide who pays the provider fees. The plan is that the buyer pays the fee on top of the price.
- **Hold limits:** set a maximum amount and a maximum holding time per deal.
