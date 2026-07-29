"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useRouter } from "next/navigation";
import {
  FiArrowLeft,
  FiChevronLeft,
  FiChevronRight,
  FiList,
  FiX,
} from "react-icons/fi";
import RotaDiariaPanel, {
  type HistoricoPonto,
} from "@/components/rota-diaria/RotaDiariaPanel";

type RotaDiariaSidebarProps = {
  onRotaChange?: (pontos: HistoricoPonto[]) => void;
  onPontoClick?: (ponto: HistoricoPonto) => void;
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

export default function RotaDiariaSidebar({
  onRotaChange,
  onPontoClick,
}: RotaDiariaSidebarProps) {
  const router = useRouter();
  const { isDesktop, ready } = useIsDesktop();
  const [expanded, setExpanded] = useState(true);

  function handleVoltarAdmin() {
    router.push("/admin");
  }

  useEffect(() => {
    if (!ready) return;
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

  if (!ready) return null;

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
            expanded ? "justify-between gap-2 px-4 py-3" : "flex-col gap-2 px-2 py-3"
          }`}
        >
          <AnimatePresence initial={false} mode="popLayout">
            {expanded ? (
              <motion.div
                key="labels"
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }}
                className="flex min-w-0 items-center gap-2"
              >
                <button
                  type="button"
                  onClick={handleVoltarAdmin}
                  aria-label="Voltar para o admin"
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-eco-border bg-eco-glass text-eco-mist transition-colors hover:border-eco-lime/50 hover:text-eco-lime"
                >
                  <FiArrowLeft size={18} />
                </button>
                <div className="min-w-0">
                  <p className="truncate font-display text-sm font-semibold tracking-[0.14em] text-eco-lime uppercase">
                    Rota diária
                  </p>
                  <p className="truncate text-[11px] text-eco-mist">
                    Histórico · Mapa
                  </p>
                </div>
              </motion.div>
            ) : (
              <motion.button
                key="voltar-collapsed"
                type="button"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={handleVoltarAdmin}
                aria-label="Voltar para o admin"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-eco-border bg-eco-glass text-eco-mist transition-colors hover:border-eco-lime/50 hover:text-eco-lime"
              >
                <FiArrowLeft size={18} />
              </motion.button>
            )}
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

        <div
          className={`min-h-0 flex-1 overflow-hidden p-3 ${
            expanded
              ? "flex"
              : "pointer-events-none absolute inset-x-0 top-16 bottom-0 opacity-0"
          }`}
          aria-hidden={!expanded}
        >
          <div className="min-h-0 w-full flex-1">
            <RotaDiariaPanel
              onRotaChange={onRotaChange}
              onPontoClick={onPontoClick}
            />
          </div>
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
              Histórico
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
        aria-label="Painel de rota diária"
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
          style={{ paddingTop: "max(0.75rem, env(safe-area-inset-top))" }}
        >
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={handleVoltarAdmin}
              aria-label="Voltar para o admin"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-eco-border bg-eco-glass text-eco-mist transition-colors hover:border-eco-lime/50 hover:text-eco-lime"
            >
              <FiArrowLeft size={20} />
            </button>
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-semibold tracking-[0.14em] text-eco-lime uppercase">
                Rota diária
              </p>
              <p className="truncate text-[11px] text-eco-mist">Histórico · Mapa</p>
            </div>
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
          <RotaDiariaPanel
            onRotaChange={onRotaChange}
            onPontoClick={onPontoClick}
          />
        </div>
      </motion.aside>

      <AnimatePresence>
        {!expanded ? (
          <motion.div
            key="rota-fabs"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className="absolute bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-4 z-[2500] flex items-center gap-2"
          >
            <button
              type="button"
              onClick={handleVoltarAdmin}
              aria-label="Voltar para o admin"
              className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-eco-border bg-eco-navy-deep/92 text-eco-mist shadow-[0_12px_32px_rgba(0,0,0,0.4)] backdrop-blur-md transition-colors hover:border-eco-lime/50 hover:text-eco-lime"
            >
              <FiArrowLeft size={20} />
            </button>
            <button
              type="button"
              onClick={() => setExpanded(true)}
              aria-label="Abrir histórico de rotas"
              className="inline-flex items-center gap-2 rounded-2xl border border-eco-lime/40 bg-eco-navy-deep/92 px-4 py-3 text-sm font-semibold text-eco-white shadow-[0_12px_32px_rgba(0,0,0,0.4)] backdrop-blur-md"
            >
              <FiList className="text-eco-lime" size={18} />
              Histórico
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
