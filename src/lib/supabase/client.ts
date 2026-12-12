import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@/lib/supabase/database.types";

export function createClient() {
	const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
	const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

	if (!url || !publishableKey) {
		throw new Error(
			"Supabase is not configured. Copy .env.example to .env.local and add your project URL and publishable key.",
		);
	}

	return createBrowserClient<Database>(url, publishableKey);
}
