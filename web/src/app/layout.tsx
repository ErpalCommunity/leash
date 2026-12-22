import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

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
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable} dark`}>
      <body className="font-sans obsidian-canvas min-h-screen selection:bg-white/15 selection:text-white">
        {children}
      </body>
    </html>
  );
}
