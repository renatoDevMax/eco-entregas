"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FaWhatsapp } from "react-icons/fa";
import { FiChevronDown, FiEdit2, FiPhone, FiPrinter } from "react-icons/fi";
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

export default function EntregaListItem({
  entrega,
  index,
  confirming,
  onConfirm,
  onEdit,
  onPrint,
}: EntregaListItemProps) {
  const [open, setOpen] = useState(false);
  const hasContato = Boolean(entrega.contato?.trim());
  const confirmed = entrega.status === "Confirmado";
  const descricao = entrega.descricao?.trim();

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
    </motion.li>
  );
}
