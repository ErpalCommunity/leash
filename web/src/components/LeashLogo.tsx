"use client";

import React from "react";

/**
 * Pure symmetric rounded abstract geometric emblem for Leash (zero letters).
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
      <rect width="32" height="32" rx="9" fill="#18181E" />
      <rect
        x="7"
        y="7"
        width="18"
        height="18"
        rx="9"
        stroke="#F4F4F5"
        strokeWidth="2.1"
        strokeDasharray="21 7.27"
        strokeLinecap="round"
        transform="rotate(-45 16 16)"
      />
      <circle cx="16" cy="16" r="3.1" fill="#34D399" />
    </svg>
  );
}
