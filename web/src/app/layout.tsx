import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://leash-stellar.vercel.app"),
  title: "Leash — On-Chain x402 Spending Firewall for AI Agents on Stellar",
  description:
    "Give your AI agent a bounded budget on Stellar. It pays HTTP 402 APIs automatically while Soroban blocks every overcharge, prompt-injected wallet, and replay attack on-chain.",
  icons: {
    icon: "/icon.svg",
  },
  openGraph: {
    type: "website",
    url: "https://leash-stellar.vercel.app",
    title: "Leash — On-Chain x402 Spending Firewall for AI Agents on Stellar",
    description:
      "Hard on-chain spending limits for autonomous AI agents paying HTTP 402 APIs on Stellar Soroban.",
    siteName: "Leash",
  },
  twitter: {
    card: "summary_large_image",
    title: "Leash — On-Chain x402 Spending Firewall for AI Agents on Stellar",
    description:
      "Hard on-chain spending limits for autonomous AI agents paying HTTP 402 APIs on Stellar Soroban.",
  },
};

export const viewport: Viewport = {
  themeColor: "#050506",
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
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500;600&family=Space+Grotesk:wght@500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-sans bg-[#050506] text-[#f4f4f5] min-h-screen antialiased selection:bg-emerald-400/20 selection:text-emerald-200">
        {children}
      </body>
    </html>
  );
}
