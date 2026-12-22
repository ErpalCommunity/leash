import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Leash — On-Chain x402 Spending Firewall for AI Agents on Stellar",
  description:
    "Put an on-chain spending cap on your AI agent. It pays x402 APIs on Stellar automatically, and Soroban blocks every overcharge and unapproved merchant.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-sans bg-[#09090b] text-[#f4f4f5] min-h-screen antialiased selection:bg-white/15 selection:text-white">
        {children}
      </body>
    </html>
  );
}
