import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
	title: "TrustTrade — Clear terms. Shared progress.",
	description:
		"A shared record for buyers and sellers to agree on terms, track each step, and resolve issues clearly.",
	referrer: "no-referrer",
};

export default function RootLayout({ children }: { children: ReactNode }) {
	return (
		<html lang="en" className="h-full antialiased">
			<body className="min-h-full flex flex-col">{children}</body>
		</html>
	);
}
