"use client";

import { useEffect, useId, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FiAlertTriangle } from "react-icons/fi";

type ConfirmRemoveModalProps = {
  open: boolean;
  nome: string;
  loading?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export default function ConfirmRemoveModal({
  open,
  nome,
  loading,
  onCancel,
  onConfirm,
}: ConfirmRemoveModalProps) {
  const titleId = useId();
  const confirmRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => confirmRef.current?.focus(), 160);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !loading) onCancel();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onCancel, loading]);

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
        >
          <motion.button
            type="button"
            aria-label="Fechar confirmação"
            className="absolute inset-0 bg-[#040b18]/75 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => {
              if (!loading) onCancel();
            }}
          />

          <motion.div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby={titleId}
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 max-h-[min(100dvh,100%)] w-full max-w-md overflow-y-auto overscroll-contain rounded-t-2xl border border-eco-border bg-[linear-gradient(165deg,rgba(22,45,89,0.98),rgba(12,26,54,0.99))] p-5 shadow-[0_30px_80px_rgba(0,0,0,0.5)] sm:max-h-[min(90dvh,640px)] sm:rounded-2xl sm:p-6"
          >
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-500/15 text-red-300 ring-1 ring-red-400/30">
              <FiAlertTriangle className="text-xl" />
            </div>

            <h2
              id={titleId}
              className="font-display text-xl font-semibold text-eco-white"
            >
              Remover entrega?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-eco-mist">
              Tem certeza que quer remover a entrega{" "}
              <span className="font-semibold text-eco-white">“{nome}”</span>?
              Essa ação não pode ser desfeita.
            </p>

            <div className="mt-6 grid grid-cols-2 gap-2 pb-[max(0px,env(safe-area-inset-bottom))] sm:flex sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={loading}
                onClick={onCancel}
                className="rounded-xl border border-eco-border px-5 py-3 text-sm font-medium text-eco-mist transition-colors duration-300 hover:border-white/25 hover:text-eco-white disabled:opacity-50"
              >
                Cancelar
              </button>
              <motion.button
                ref={confirmRef}
                type="button"
                disabled={loading}
                onClick={onConfirm}
                whileHover={loading ? undefined : { scale: 1.015 }}
                whileTap={loading ? undefined : { scale: 0.985 }}
                className="rounded-xl bg-red-500/90 px-5 py-3 text-sm font-semibold text-white transition-colors duration-300 hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {loading ? "Removendo..." : "Remover"}
              </motion.button>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
