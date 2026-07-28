"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  FiChevronLeft,
  FiChevronRight,
  FiList,
  FiX,
} from "react-icons/fi";
import EntregasPanel from "@/components/entregas/EntregasPanel";
import type { EntregaListItemData } from "@/components/entregas/EntregaListItem";

type AdminSidebarProps = {
  onEntregasChange: (entregas: EntregaListItemData[]) => void;
};

function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(min-width: 768px)");
    const sync = () => setIsDesktop(media.matches);
    sync();
    setReady(true);
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  return { isDesktop, ready };
}

export default function AdminSidebar({ onEntregasChange }: AdminSidebarProps) {
  const { isDesktop, ready } = useIsDesktop();
  const [expanded, setExpanded] = useState(true);

  useEffect(() => {
    if (!ready) return;
    // Desktop: painel aberto. Mobile: mapa em tela cheia primeiro.
    setExpanded(isDesktop);
  }, [isDesktop, ready]);

  useEffect(() => {
    if (!ready || isDesktop || !expanded) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [expanded, isDesktop, ready]);

  const panel = (
    <EntregasPanel
      variant="sidebar"
      refreshIntervalMs={30000}
      onEntregasChange={onEntregasChange}
    />
  );

  if (!ready) {
    return null;
  }

  if (isDesktop) {
    return (
      <motion.aside
        initial={false}
        animate={{ width: expanded ? 420 : 64 }}
        transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
        className="absolute top-0 left-0 z-[2500] flex h-full flex-col border-r border-eco-border bg-eco-navy-deep/92 shadow-[8px_0_40px_rgba(0,0,0,0.45)] backdrop-blur-xl"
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
            {expanded ? (
              <FiChevronLeft size={18} />
            ) : (
              <FiChevronRight size={18} />
            )}
          </button>
        </div>

        <div
          className={`min-h-0 flex-1 overflow-hidden p-3 ${
            expanded
              ? "flex"
              : "pointer-events-none absolute inset-x-0 top-16 bottom-0 opacity-0"
          }`}
          aria-hidden={!expanded}
        >
          <div className="min-h-0 w-full flex-1">{panel}</div>
        </div>

        {!expanded ? (
          <div className="flex flex-1 flex-col items-center gap-3 py-4">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-eco-border bg-eco-glass text-eco-lime">
              <FiList size={18} />
            </span>
            <p
              className="text-[10px] tracking-[0.28em] text-eco-mist uppercase"
              style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}
            >
              Entregas
            </p>
          </div>
        ) : null}
      </motion.aside>
    );
  }

  return (
    <>
      <motion.aside
        role="dialog"
        aria-modal={expanded}
        aria-label="Painel de entregas"
        initial={false}
        animate={{ y: expanded ? 0 : "100%" }}
        transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
        className={`absolute inset-0 z-[2500] flex h-dvh w-full flex-col bg-eco-navy-deep ${
          expanded ? "pointer-events-auto" : "pointer-events-none"
        }`}
        aria-hidden={!expanded}
      >
        <div
          className="flex shrink-0 items-center justify-between gap-3 border-b border-eco-border px-4 py-3"
          style={{
            paddingTop: "max(0.75rem, env(safe-area-inset-top))",
          }}
        >
          <div className="min-w-0">
            <p className="truncate font-display text-sm font-semibold tracking-[0.14em] text-eco-lime uppercase">
              Operações
            </p>
            <p className="truncate text-[11px] text-eco-mist">
              Entregas · Admin
            </p>
          </div>
          <button
            type="button"
            onClick={() => setExpanded(false)}
            aria-label="Fechar painel"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-eco-border bg-eco-glass text-eco-mist transition-colors hover:border-eco-lime/50 hover:text-eco-lime"
          >
            <FiX size={20} />
          </button>
        </div>

        <div
          className="flex min-h-0 flex-1 flex-col overflow-hidden px-3 pt-3"
          style={{
            paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))",
          }}
        >
          <div className="flex h-full min-h-0 w-full flex-col">{panel}</div>
        </div>
      </motion.aside>

      <AnimatePresence>
        {!expanded ? (
          <motion.button
            key="admin-fab"
            type="button"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            onClick={() => setExpanded(true)}
            aria-label="Abrir painel de entregas"
            className="absolute bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-4 z-[2500] inline-flex items-center gap-2 rounded-2xl border border-eco-lime/40 bg-eco-navy-deep/92 px-4 py-3 text-sm font-semibold text-eco-white shadow-[0_12px_32px_rgba(0,0,0,0.4)] backdrop-blur-md"
          >
            <FiList className="text-eco-lime" size={18} />
            Entregas
          </motion.button>
        ) : null}
      </AnimatePresence>
    </>
  );
}
