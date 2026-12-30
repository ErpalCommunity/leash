import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "Leash — On-Chain x402 Spending Firewall for AI Agents on Stellar";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background: "#050506",
          color: "#f4f4f5",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <div
              style={{
                width: "44px",
                height: "44px",
                borderRadius: "12px",
                background: "#141419",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <div
                style={{
                  width: "14px",
                  height: "14px",
                  borderRadius: "999px",
                  background: "#34d399",
                }}
              />
            </div>
            <span style={{ fontSize: "26px", fontWeight: 700, letterSpacing: "-0.02em" }}>
              Leash
            </span>
          </div>
          <div
            style={{
              padding: "10px 20px",
              borderRadius: "999px",
              background: "#141419",
              color: "#34d399",
              fontSize: "18px",
              fontWeight: 600,
            }}
          >
            Stellar Soroban · Protocol 30 · x402
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px", maxWidth: "960px" }}>
          <div
            style={{
              fontSize: "68px",
              fontWeight: 700,
              lineHeight: 1.04,
              letterSpacing: "-0.04em",
              color: "#f4f4f5",
            }}
          >
            Hard on-chain spending limits
          </div>
          <div
            style={{
              fontSize: "68px",
              fontWeight: 700,
              lineHeight: 1.04,
              letterSpacing: "-0.04em",
              color: "#34d399",
            }}
          >
            for AI agents on Stellar.
          </div>
          <div style={{ fontSize: "24px", color: "#a1a1aa", marginTop: "8px" }}>
            Autonomous HTTP 402 micropayments with per-call caps, 24h rolling budgets, merchant allowlists, and 0 XLM prompt-injection leaks.
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", gap: "14px" }}>
            {["Per-Call Cap", "24h Rolling Window", "Merchant Allowlist", "1-Click Kill Switch"].map(
              (pill) => (
                <div
                  key={pill}
                  style={{
                    padding: "10px 18px",
                    borderRadius: "999px",
                    background: "#121216",
                    color: "#d4d4d8",
                    fontSize: "17px",
                  }}
                >
                  {pill}
                </div>
              )
            )}
          </div>
          <div style={{ fontSize: "20px", color: "#71717a" }}>leash-stellar.vercel.app</div>
        </div>
      </div>
    ),
    { ...size }
  );
}
