"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FiChevronLeft, FiChevronRight, FiMenu } from "react-icons/fi";
import EntregasPanel from "@/components/entregas/EntregasPanel";
import type { EntregaListItemData } from "@/components/entregas/EntregaListItem";

type AdminSidebarProps = {
  onEntregasChange: (entregas: EntregaListItemData[]) => void;
};

export default function AdminSidebar({ onEntregasChange }: AdminSidebarProps) {
  const [expanded, setExpanded] = useState(true);

  return (
    <motion.aside
      initial={false}
      animate={{ width: expanded ? 420 : 64 }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      className="absolute top-0 left-0 z-[1000] flex h-full flex-col border-r border-eco-border bg-eco-navy-deep/88 shadow-[8px_0_40px_rgba(0,0,0,0.35)] backdrop-blur-xl"
    >
      <div
        className={`flex items-center border-b border-eco-border ${
          expanded ? "justify-between px-4 py-3" : "justify-center px-2 py-3"
        }`}
      >
        <AnimatePresence initial={false} mode="popLayout">
          {expanded ? (
            <motion.div
              key="labels"
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -8 }}
              className="min-w-0"
            >
              <p className="truncate font-display text-sm font-semibold tracking-[0.14em] text-eco-lime uppercase">
                Operações
              </p>
              <p className="truncate text-[11px] text-eco-mist">
                Entregas · Admin
              </p>
            </motion.div>
          ) : null}
        </AnimatePresence>

        <button
          type="button"
          onClick={() => setExpanded((current) => !current)}
          aria-label={expanded ? "Recolher painel" : "Expandir painel"}
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-eco-border bg-eco-glass text-eco-mist transition-colors hover:border-eco-lime/50 hover:text-eco-lime"
        >
          {expanded ? <FiChevronLeft size={18} /> : <FiChevronRight size={18} />}
        </button>
      </div>

      {/* Mantém o painel montado (polling SWR + mapa) mesmo recolhido. */}
      <div
        className={`min-h-0 flex-1 overflow-hidden p-3 ${
          expanded ? "flex" : "hidden"
        }`}
      >
        <div className="min-h-0 w-full flex-1">
            <EntregasPanel
              variant="sidebar"
              refreshIntervalMs={30000}
              onEntregasChange={onEntregasChange}
            />
        </div>
      </div>

      {!expanded ? (
        <div className="flex flex-1 flex-col items-center gap-3 py-4">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-eco-border bg-eco-glass text-eco-lime">
            <FiMenu size={18} />
          </span>
          <p
            className="write-vertical text-[10px] tracking-[0.28em] text-eco-mist uppercase"
            style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}
          >
            Entregas
          </p>
        </div>
      ) : null}
    </motion.aside>
  );
}
