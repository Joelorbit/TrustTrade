import { randomUUID } from "node:crypto";

export function IdempotencyField({ value = randomUUID() }: { value?: string }) {
	return <input type="hidden" name="idempotencyKey" value={value} />;
}
