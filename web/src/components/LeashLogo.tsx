"use client";

import React from "react";

/**
 * Pure symmetric rounded abstract geometric emblem for Leash (zero letters).
 * Interlocking orbital tether arcs enclosing a bounded core.
 */
export function LeashLogo({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Leash emblem"
    >
      <rect
        x="1"
        y="1"
        width="30"
        height="30"
        rx="8"
        fill="#0E0C0A"
        stroke="rgba(210,173,102,0.35)"
        strokeWidth="1"
      />
      <rect
        x="7"
        y="7"
        width="18"
        height="18"
        rx="9"
        stroke="#ECE4D6"
        strokeWidth="1.9"
        strokeDasharray="21 7.27"
        strokeLinecap="round"
        transform="rotate(-45 16 16)"
      />
      <circle cx="16" cy="16" r="3" fill="#D2AD66" />
    </svg>
  );
}
