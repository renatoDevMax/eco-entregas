"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import { createPortal } from "react-dom";
import { FaWhatsapp } from "react-icons/fa";
import {
  FiChevronDown,
  FiEdit2,
  FiMaximize2,
  FiPhone,
  FiPrinter,
  FiX,
} from "react-icons/fi";
import { HiOutlineCheckCircle } from "react-icons/hi2";
import IconButton from "@/components/entregas/IconButton";
import { sanitizeWhatsApp } from "@/lib/dates";
import type { Entregas } from "@/objetosReferencia";

export type EntregaListItemData = Entregas & {
  _id: string;
};

type EntregaListItemProps = {
  entrega: EntregaListItemData;
  index: number;
  confirming: boolean;
  onConfirm: (id: string) => void;
  onEdit: (entrega: EntregaListItemData) => void;
  onPrint: (entrega: EntregaListItemData) => void;
};

function FotoFullscreen({
  open,
  src,
  nome,
  onClose,
}: {
  open: boolean;
  src: string;
  nome: string;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {open ? (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={`Foto da entrega de ${nome}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/90 p-3 backdrop-blur-sm sm:p-8"
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar foto"
            className="absolute top-[max(1rem,env(safe-area-inset-top))] right-4 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-black/55 text-white transition-colors hover:border-eco-lime/60 hover:text-eco-lime"
          >
            <FiX size={24} />
          </button>

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            onClick={(event) => event.stopPropagation()}
            className="relative h-full w-full"
          >
            <Image
              src={src}
              alt={`Comprovante da entrega de ${nome}`}
              fill
              sizes="100vw"
              className="object-contain"
              priority
            />
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}

export default function EntregaListItem({
  entrega,
  index,
  confirming,
  onConfirm,
  onEdit,
  onPrint,
}: EntregaListItemProps) {
  const [open, setOpen] = useState(false);
  const [fotoAberta, setFotoAberta] = useState(false);
  const hasContato = Boolean(entrega.contato?.trim());
  const confirmed = entrega.status === "Confirmado";
  const descricao = entrega.descricao?.trim();
  const foto = typeof entrega.foto === "string" ? entrega.foto.trim() : "";

  function openWhatsApp() {
    const phone = sanitizeWhatsApp(entrega.contato);
    if (!phone) return;
    const message = encodeURIComponent(
      `Olá ${entrega.nome}! Aqui é da EcoClean, sobre a sua entrega.`,
    );
    window.open(
      `https://wa.me/${phone}?text=${message}`,
      "_blank",
      "noopener,noreferrer",
    );
  }

  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{
        delay: Math.min(index * 0.04, 0.35),
        duration: 0.4,
        ease: [0.22, 1, 0.36, 1],
      }}
      className="border-b border-eco-border/70 last:border-b-0"
    >
      <div
        role="button"
        tabIndex={0}
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            setOpen((current) => !current);
          }
        }}
        className="group flex cursor-pointer items-center justify-between gap-4 px-1 py-4 transition-colors duration-300 hover:bg-eco-glass/40"
      >
        <div className="flex min-w-0 items-center gap-3">
          <motion.span
            animate={{ rotate: open ? 180 : 0 }}
            transition={{ duration: 0.25 }}
            className="text-eco-mist transition-colors duration-300 group-hover:text-eco-lime"
          >
            <FiChevronDown />
          </motion.span>
          <div className="min-w-0">
            <p
              className={`truncate font-medium transition-colors duration-300 ${
                confirmed
                  ? "text-eco-mist/80 line-through decoration-eco-mist/70"
                  : "text-eco-white group-hover:text-eco-lime-bright"
              }`}
            >
              {entrega.nome}
            </p>
            {entrega.status !== "Pendente" ? (
              <p className="mt-0.5 text-xs tracking-wide text-eco-mist">
                {entrega.status}
              </p>
            ) : null}
          </div>
        </div>

        <div
          className="flex shrink-0 items-center gap-2"
          onClick={(event) => event.stopPropagation()}
        >
          {hasContato ? (
            <IconButton label="WhatsApp" tone="whatsapp" onClick={openWhatsApp}>
              <FaWhatsapp />
            </IconButton>
          ) : null}

          <IconButton
            label={confirmed ? "Confirmado" : "Confirmar"}
            tone={confirmed ? "lime" : "default"}
            disabled={confirmed || confirming}
            onClick={() => onConfirm(entrega._id)}
          >
            <HiOutlineCheckCircle />
          </IconButton>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {open ? (
          <motion.div
            key="details"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="mb-4 ml-7 space-y-3 rounded-xl border border-eco-border/60 bg-eco-navy-deep/35 px-4 py-3.5">
              {hasContato ? (
                <div className="flex items-start gap-2.5 text-sm">
                  <FiPhone className="mt-0.5 shrink-0 text-eco-lime" />
                  <div>
                    <p className="text-[10px] tracking-[0.18em] text-eco-mist uppercase">
                      Contato
                    </p>
                    <p className="text-eco-white">{entrega.contato}</p>
                  </div>
                </div>
              ) : null}

              <div className="text-sm">
                <p className="text-[10px] tracking-[0.18em] text-eco-mist uppercase">
                  Descrição
                </p>
                <p className={`mt-1 ${descricao ? "text-eco-white" : "text-eco-mist italic"}`}>
                  {descricao || "Sem informações adicionais"}
                </p>
              </div>

              {foto ? (
                <div>
                  <p className="mb-2 text-[10px] tracking-[0.18em] text-eco-mist uppercase">
                    Foto da entrega
                  </p>
                  <button
                    type="button"
                    onClick={() => setFotoAberta(true)}
                    className="group/foto relative block h-28 w-40 overflow-hidden rounded-xl border border-eco-border bg-eco-navy-deep transition-colors hover:border-eco-lime/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-eco-lime"
                    aria-label={`Ampliar foto da entrega de ${entrega.nome}`}
                  >
                    <Image
                      src={foto}
                      alt={`Foto da entrega de ${entrega.nome}`}
                      fill
                      sizes="160px"
                      className="object-cover transition-transform duration-300 group-hover/foto:scale-105"
                    />
                    <span className="absolute right-2 bottom-2 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-black/65 text-white backdrop-blur-sm">
                      <FiMaximize2 size={15} />
                    </span>
                  </button>
                </div>
              ) : null}

              <div className="flex justify-end gap-2 pt-1">
                <IconButton label="Imprimir" onClick={() => onPrint(entrega)}>
                  <FiPrinter />
                </IconButton>
                <IconButton label="Editar" onClick={() => onEdit(entrega)}>
                  <FiEdit2 />
                </IconButton>
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {foto ? (
        <FotoFullscreen
          open={fotoAberta}
          src={foto}
          nome={entrega.nome}
          onClose={() => setFotoAberta(false)}
        />
      ) : null}
    </motion.li>
  );
}
