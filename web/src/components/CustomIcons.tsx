"use client";

import React from "react";

/** Bespoke thin-line monochrome editorial icons (30x30) — zero generic icon circles */

export function IconHttp402({ className = "w-7 h-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 30 30" fill="none" className={className} aria-hidden="true">
      <rect x="3" y="5" width="24" height="20" stroke="currentColor" strokeWidth="1.25" />
      <line x1="3" y1="10.5" x2="27" y2="10.5" stroke="currentColor" strokeWidth="1.25" />
      <path d="M8.5 16.5L11.5 19L8.5 21.5" stroke="currentColor" strokeWidth="1.25" strokeLinecap="square" />
      <line x1="14" y1="21.5" x2="21.5" y2="21.5" stroke="currentColor" strokeWidth="1.25" />
    </svg>
  );
}

export function IconPolicyGate({ className = "w-7 h-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 30 30" fill="none" className={className} aria-hidden="true">
      <path d="M15 3.5L25.5 7.5V15.5C25.5 21.2 21.1 25.1 15 27C8.9 25.1 4.5 21.2 4.5 15.5V7.5L15 3.5Z" stroke="currentColor" strokeWidth="1.25" />
      <circle cx="15" cy="14.5" r="3" stroke="currentColor" strokeWidth="1.25" />
      <line x1="15" y1="17.5" x2="15" y2="21.5" stroke="currentColor" strokeWidth="1.25" />
    </svg>
  );
}

export function IconAtomicSettle({ className = "w-7 h-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 30 30" fill="none" className={className} aria-hidden="true">
      <circle cx="8" cy="15" r="3.5" stroke="currentColor" strokeWidth="1.25" />
      <circle cx="22" cy="15" r="3.5" stroke="currentColor" strokeWidth="1.25" />
      <line x1="11.5" y1="15" x2="18.5" y2="15" stroke="currentColor" strokeWidth="1.25" />
      <path d="M15.5 12L18.5 15L15.5 18" stroke="currentColor" strokeWidth="1.25" />
      <line x1="8" y1="6.5" x2="22" y2="6.5" stroke="currentColor" strokeWidth="1" strokeDasharray="2 2" opacity="0.6" />
      <line x1="8" y1="23.5" x2="22" y2="23.5" stroke="currentColor" strokeWidth="1" strokeDasharray="2 2" opacity="0.6" />
    </svg>
  );
}

export function IconAuditLedger({ className = "w-7 h-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 30 30" fill="none" className={className} aria-hidden="true">
      <rect x="5" y="3.5" width="20" height="23" stroke="currentColor" strokeWidth="1.25" />
      <line x1="9" y1="9.5" x2="21" y2="9.5" stroke="currentColor" strokeWidth="1.25" />
      <line x1="9" y1="14.5" x2="18" y2="14.5" stroke="currentColor" strokeWidth="1.25" />
      <line x1="9" y1="19.5" x2="15" y2="19.5" stroke="currentColor" strokeWidth="1.25" />
      <path d="M17.5 20.5L19.5 22.5L23 18.5" stroke="currentColor" strokeWidth="1.25" />
    </svg>
  );
}
