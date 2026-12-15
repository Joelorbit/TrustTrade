"use client";

import { useActionState, useState } from "react";
import { formatFileSize } from "@/features/deals/domain/file-size";
import { MAX_EVIDENCE_BYTES } from "@/features/deals/server/validation";
import { addEvidenceAction } from "@/features/deals/server/actions";
import type { DealActionState } from "@/features/deals/ui/action-state";

const initialState: DealActionState = {};

export function EvidenceForm({
  dealId,
  evidenceType,
  label,
  idempotencyKey,
  paymentSubmitKey,
}: {
  dealId: string;
  evidenceType: "payment" | "delivery" | "dispute";
  label: string;
  idempotencyKey: string;
  paymentSubmitKey?: string;
}) {
  const [state, action, pending] = useActionState(
    addEvidenceAction,
    initialState,
  );
  const [file, setFile] = useState<File | null>(null);

  const tooLarge = file !== null && file.size > MAX_EVIDENCE_BYTES;

  return (
    <form
      action={action}
      className="form-stack compact-form"
      encType="multipart/form-data"
    >
      <input type="hidden" name="dealId" value={dealId} />
      <input type="hidden" name="evidenceType" value={evidenceType} />
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
      {paymentSubmitKey && (
        <input type="hidden" name="paymentSubmitKey" value={paymentSubmitKey} />
      )}
      <label className="field-label">
        {label}
        <textarea
          name="note"
          maxLength={2000}
          rows={3}
          placeholder="Add a reference or short note."
        />
      </label>
      <label className="field-label">
        Attach a file{" "}
        <span className="field-optional">
          Optional · JPG, PNG, WebP, PDF · max 5 MB
        </span>
        <input
          name="file"
          type="file"
          accept="image/jpeg,image/png,image/webp,application/pdf"
          onChange={(event) => setFile(event.target.files?.[0] ?? null)}
        />
      </label>

      {file && (
        <p className="field-optional">
          {file.name} · {formatFileSize(file.size)}
        </p>
      )}

      {tooLarge && (
        <p className="notice notice-error" role="alert">
          This file is larger than 5 MB. Choose a smaller file.
        </p>
      )}

      {state.error && (
        <p className="notice notice-error" role="alert">
          {state.error}
        </p>
      )}
      {state.success && (
        <p className="notice notice-success" role="status">
          {state.success}
        </p>
      )}
      <button
        className="button button-primary button-small"
        type="submit"
        disabled={pending || tooLarge}
      >
        {pending
          ? "Saving evidence…"
          : evidenceType === "payment"
            ? "Submit to seller"
            : "Add evidence"}
      </button>
    </form>
  );
}
