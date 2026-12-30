"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  LEASH_CONTRACT_ID,
  explorerContractUrl,
  shortAddr,
} from "@/lib/config";

interface CommandItem {
  id: string;
  group: string;
  label: string;
  hint: string;
  action: () => void;
}

export function CommandPalette({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(0);
  const [toast, setToast] = useState<string | null>(null);

  const items: CommandItem[] = useMemo(
    () => [
      {
        id: "console",
        group: "Navigation",
        label: "Open Live Agent Console",
        hint: "/app",
        action: () => {
          onClose();
          router.push("/app");
        },
      },
      {
        id: "simulator",
        group: "Navigation",
        label: "Jump to Interactive Policy Simulator",
        hint: "#simulator",
        action: () => {
          onClose();
          router.push("/#simulator");
        },
      },
      {
        id: "docs",
        group: "Navigation",
        label: "Read Architecture & TypeScript SDK Docs",
        hint: "/docs",
        action: () => {
          onClose();
          router.push("/docs");
        },
      },
      {
        id: "copy-contract",
        group: "Stellar Testnet",
        label: `Copy Soroban Contract ID (${shortAddr(LEASH_CONTRACT_ID, 6, 5)})`,
        hint: "Clipboard",
        action: () => {
          if (LEASH_CONTRACT_ID) {
            navigator.clipboard.writeText(LEASH_CONTRACT_ID);
            setToast("Copied Soroban Contract ID");
            setTimeout(() => {
              setToast(null);
              onClose();
            }, 650);
          }
        },
      },
      {
        id: "explorer",
        group: "Stellar Testnet",
        label: "Inspect LeashVault on Stellar Expert",
        hint: "stellar.expert ↗",
        action: () => {
          onClose();
          if (LEASH_CONTRACT_ID) {
            window.open(explorerContractUrl(LEASH_CONTRACT_ID), "_blank", "noopener,noreferrer");
          }
        },
      },
      {
        id: "github",
        group: "Source",
        label: "Open Public GitHub Repository",
        hint: "ErpalCommunity/leash ↗",
        action: () => {
          onClose();
          window.open("https://github.com/ErpalCommunity/leash", "_blank", "noopener,noreferrer");
        },
      },
    ],
    [onClose, router]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (i) =>
        i.label.toLowerCase().includes(q) ||
        i.group.toLowerCase().includes(q) ||
        i.hint.toLowerCase().includes(q)
    );
  }, [items, query]);

  useEffect(() => {
    setSelected(0);
  }, [query, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelected((s) => (filtered.length ? (s + 1) % filtered.length : 0));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelected((s) =>
          filtered.length ? (s - 1 + filtered.length) % filtered.length : 0
        );
      } else if (e.key === "Enter" && filtered[selected]) {
        e.preventDefault();
        filtered[selected].action();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, filtered, selected, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={onClose}
          className="fixed inset-0 z-[90] bg-black/70 backdrop-blur-md flex items-start justify-center pt-[14vh] px-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -6 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg surface-card rounded-3xl overflow-hidden"
          >
            <div className="px-5 py-4 bg-[#131318] flex items-center gap-3">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="w-4 h-4 text-zinc-400 shrink-0"
              >
                <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2.2" />
                <path
                  d="M20 20L16.65 16.65"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
              </svg>
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to console, simulator, docs, or copy contract..."
                className="w-full bg-transparent text-[14px] text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
              />
              <span className="px-2 py-0.5 rounded-md bg-[#1d1d24] text-[10px] font-mono text-zinc-400">
                ESC
              </span>
            </div>

            <div className="p-2 max-h-[340px] overflow-y-auto">
              {toast ? (
                <div className="py-8 text-center text-[13px] font-mono text-emerald-400">
                  {toast}
                </div>
              ) : filtered.length === 0 ? (
                <div className="py-8 text-center text-[13px] text-zinc-500">
                  No matching commands
                </div>
              ) : (
                filtered.map((item, idx) => {
                  const active = idx === selected;
                  return (
                    <button
                      key={item.id}
                      onMouseEnter={() => setSelected(idx)}
                      onClick={item.action}
                      className={`w-full text-left px-4 py-3 rounded-2xl flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                        active
                          ? "bg-[#1a1a22] text-zinc-50"
                          : "text-zinc-300 hover:bg-[#14141a]"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                          {item.group}
                        </div>
                        <div className="text-[13px] font-medium truncate mt-0.5">
                          {item.label}
                        </div>
                      </div>
                      <span className="text-[11px] font-mono text-zinc-500 shrink-0">
                        {item.hint}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
