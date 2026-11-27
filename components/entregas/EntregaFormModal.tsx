"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FiCalendar, FiX } from "react-icons/fi";
import ConfirmRemoveModal from "@/components/entregas/ConfirmRemoveModal";
import type { EntregaListItemData } from "@/components/entregas/EntregaListItem";
import { dateToInputValue, formatBrDate, todayInputValue } from "@/lib/dates";
import { formatPhoneMask, isValidPhone } from "@/lib/phone";
import type { Entregas } from "@/objetosReferencia";

type EntregaFormModalProps = {
  open: boolean;
  entrega?: EntregaListItemData | null;
  onClose: () => void;
  onSaved: () => void;
};

type FormState = {
  data: string;
  nome: string;
  descricao: string;
  status: Entregas["status"];
  contato: string;
  entregadorDefinido: string;
  numeroNotas: number;
};

const STATUS_OPTIONS: Entregas["status"][] = [
  "Pendente",
  "Confirmado",
  "Cancelado",
  "Andamento",
];

const ENTREGADOR_OPTIONS = ["Emanuel", "Marcos"] as const;
const NUMERO_NOTAS_OPTIONS = [1, 2, 3, 4, 5] as const;

const fieldClass =
  "w-full rounded-xl border border-eco-border bg-eco-navy-deep/55 px-3.5 py-3 text-eco-white outline-none transition-all duration-300 placeholder:text-white/30 focus:border-eco-lime/60 focus:shadow-[0_0_0_3px_rgba(118,188,33,0.15)]";

function emptyForm(): FormState {
  return {
    data: todayInputValue(),
    nome: "",
    descricao: "",
    status: "Pendente",
    contato: "",
    entregadorDefinido: "Emanuel",
    numeroNotas: 1,
  };
}

function formFromEntrega(entrega: EntregaListItemData): FormState {
  const salvo =
    typeof entrega.entregadorDefinido === "string"
      ? entrega.entregadorDefinido.trim()
      : "";
  const entregador =
    (ENTREGADOR_OPTIONS as readonly string[]).includes(salvo) || salvo === "Luiz"
      ? salvo
      : "Emanuel";

  const notas =
    typeof entrega.numeroNotas === "number" &&
    (NUMERO_NOTAS_OPTIONS as readonly number[]).includes(entrega.numeroNotas)
      ? entrega.numeroNotas
      : 1;

  return {
    data: dateToInputValue(entrega.data),
    nome: entrega.nome ?? "",
    descricao: entrega.descricao ?? "",
    status: entrega.status ?? "Pendente",
    contato: formatPhoneMask(entrega.contato ?? ""),
    entregadorDefinido: entregador,
    numeroNotas: notas,
  };
}

export default function EntregaFormModal({
  open,
  entrega = null,
  onClose,
  onSaved,
}: EntregaFormModalProps) {
  const isEdit = Boolean(entrega?._id);
  const titleId = useId();
  const nomeRef = useRef<HTMLInputElement>(null);
  const dateInputRef = useRef<HTMLInputElement>(null);
  const busyRef = useRef(false);
  const confirmRemoveOpenRef = useRef(false);
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [confirmRemoveOpen, setConfirmRemoveOpen] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState<FormState>(emptyForm);
  const onCloseRef = useRef(onClose);
  const prevOpenRef = useRef(false);
  const prevEntregaIdRef = useRef<string | null>(null);

  confirmRemoveOpenRef.current = confirmRemoveOpen;
  onCloseRef.current = onClose;

  const entregaId = entrega?._id ?? null;

  // Só reinicia o formulário ao ABRIR o modal ou trocar a entrega editada.
  // Não depende de onClose — o polling do SWR recria essa função e apagava o form.
  useEffect(() => {
    if (!open) {
      prevOpenRef.current = false;
      prevEntregaIdRef.current = null;
      setConfirmRemoveOpen(false);
      return;
    }

    const justOpened = !prevOpenRef.current;
    const entregaChanged = prevEntregaIdRef.current !== entregaId;
    prevOpenRef.current = true;
    prevEntregaIdRef.current = entregaId;

    if (!justOpened && !entregaChanged) return;

    busyRef.current = false;
    setForm(entrega ? formFromEntrega(entrega) : emptyForm());
    setError("");
    setSaving(false);
    setRemoving(false);
    setConfirmRemoveOpen(false);

    const timer = window.setTimeout(() => nomeRef.current?.focus(), 180);
    return () => window.clearTimeout(timer);
    // entrega é lido só ao abrir / trocar id — evita reset no polling do SWR
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intencional
  }, [open, entregaId]);

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.key === "Escape" &&
        !busyRef.current &&
        !confirmRemoveOpenRef.current
      ) {
        onCloseRef.current();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  function openRemoveConfirm() {
    setError("");
    setConfirmRemoveOpen(true);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");

    const nome = form.nome.trim();
    if (!nome) {
      setError("Informe o nome da entrega.");
      return;
    }

    if (!isValidPhone(form.contato)) {
      setError("Contato inválido. Use DDD + 8 ou 9 dígitos.");
      return;
    }

    busyRef.current = true;
    setSaving(true);

    const payload = {
      data: form.data,
      nome,
      descricao: form.descricao.trim(),
      status: form.status,
      contato: form.contato.trim(),
      entregadorDefinido: form.entregadorDefinido,
      numeroNotas: form.numeroNotas,
    };

    try {
      const response = await fetch(
        isEdit ? `/api/entregas/${entrega!._id}` : "/api/entregas",
        {
          method: isEdit ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );

      const data = await response.json();

      if (!response.ok || !data.ok) {
        setError(data.message || "Não foi possível salvar a entrega.");
        busyRef.current = false;
        setSaving(false);
        return;
      }

      onClose();
      window.setTimeout(() => onSaved(), 180);
    } catch {
      setError("Erro de conexão ao salvar a entrega.");
      busyRef.current = false;
      setSaving(false);
    }
  }

  async function handleRemove() {
    if (!entrega?._id) return;

    busyRef.current = true;
    setRemoving(true);
    setError("");

    try {
      const response = await fetch(`/api/entregas/${entrega._id}`, {
        method: "DELETE",
      });
      const data = await response.json();

      if (!response.ok || !data.ok) {
        setError(data.message || "Não foi possível remover a entrega.");
        busyRef.current = false;
        setRemoving(false);
        setConfirmRemoveOpen(false);
        return;
      }

      setConfirmRemoveOpen(false);
      onClose();
      window.setTimeout(() => onSaved(), 180);
    } catch {
      setError("Erro de conexão ao remover a entrega.");
      busyRef.current = false;
      setRemoving(false);
      setConfirmRemoveOpen(false);
    }
  }

  const busy = saving || removing;

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  return (
    <>
      <AnimatePresence>
        {open ? (
          <motion.div
            className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            <motion.button
              type="button"
              aria-label="Fechar modal"
              className="absolute inset-0 bg-[#061022]/72 backdrop-blur-sm"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                if (!busyRef.current) onClose();
              }}
            />

            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby={titleId}
              initial={{ opacity: 0, y: 40, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 24, scale: 0.98 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 flex max-h-[min(100dvh,100%)] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl border border-eco-border bg-[linear-gradient(165deg,rgba(22,45,89,0.98),rgba(12,26,54,0.99))] shadow-[0_30px_80px_rgba(0,0,0,0.45)] sm:max-h-[min(92dvh,840px)] sm:rounded-2xl"
            >
              <div className="flex shrink-0 items-start justify-between gap-3 border-b border-eco-border/60 px-4 pt-4 pb-3 sm:px-6 sm:pt-5 sm:pb-4">
                <div className="min-w-0">
                  <p className="text-[10px] tracking-[0.22em] text-eco-mist uppercase">
                    {isEdit ? "Editar entrega" : "Nova entrega"}
                  </p>
                  <h2
                    id={titleId}
                    className="font-display text-xl font-semibold text-eco-white sm:text-2xl"
                  >
                    {isEdit ? "Editar Entrega" : "Adicionar Entrega"}
                  </h2>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={onClose}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-eco-border text-eco-mist transition-colors duration-300 hover:border-eco-lime/40 hover:text-eco-lime disabled:opacity-50"
                >
                  <FiX />
                </button>
              </div>

              <form
                onSubmit={handleSubmit}
                className="flex min-h-0 flex-1 flex-col"
              >
                <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6">
                  <label className="block space-y-2">
                    <span className="text-xs tracking-wide text-eco-mist uppercase">
                      Data
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const input = dateInputRef.current;
                        if (!input) return;
                        if (typeof input.showPicker === "function") {
                          input.showPicker();
                        } else {
                          input.focus();
                          input.click();
                        }
                      }}
                      className="group relative flex w-full items-center gap-2.5 rounded-xl border border-eco-border bg-eco-navy-deep/55 px-3.5 py-3 text-left transition-all duration-300 hover:border-eco-lime/45"
                    >
                      <FiCalendar className="text-eco-lime" />
                      <span className="font-medium text-eco-white tabular-nums">
                        {formatBrDate(form.data)}
                      </span>
                      <input
                        ref={dateInputRef}
                        type="date"
                        value={form.data}
                        onChange={(e) =>
                          setForm((current) => ({
                            ...current,
                            data: e.target.value,
                          }))
                        }
                        className="pointer-events-none absolute inset-0 opacity-0"
                        tabIndex={-1}
                        aria-hidden
                      />
                    </button>
                  </label>

                  <label className="block space-y-2">
                    <span className="text-xs tracking-wide text-eco-mist uppercase">
                      Nome
                    </span>
                    <input
                      ref={nomeRef}
                      type="text"
                      value={form.nome}
                      onChange={(e) =>
                        setForm((current) => ({
                          ...current,
                          nome: e.target.value,
                        }))
                      }
                      className={fieldClass}
                      placeholder="Nome do cliente"
                      required
                    />
                  </label>

                  <label className="block space-y-2">
                    <span className="text-xs tracking-wide text-eco-mist uppercase">
                      Descrição
                    </span>
                    <textarea
                      value={form.descricao}
                      onChange={(e) =>
                        setForm((current) => ({
                          ...current,
                          descricao: e.target.value,
                        }))
                      }
                      rows={3}
                      className={`${fieldClass} resize-none`}
                      placeholder="Detalhes da entrega"
                    />
                  </label>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block space-y-2">
                      <span className="text-xs tracking-wide text-eco-mist uppercase">
                        Status
                      </span>
                      <select
                        value={form.status}
                        onChange={(e) =>
                          setForm((current) => ({
                            ...current,
                            status: e.target.value as Entregas["status"],
                          }))
                        }
                        className={`${fieldClass} appearance-none`}
                      >
                        {STATUS_OPTIONS.map((status) => (
                          <option
                            key={status}
                            value={status}
                            className="bg-eco-navy"
                          >
                            {status}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="block space-y-2">
                      <span className="text-xs tracking-wide text-eco-mist uppercase">
                        Contato
                      </span>
                      <input
                        type="tel"
                        inputMode="numeric"
                        value={form.contato}
                        onChange={(e) =>
                          setForm((current) => ({
                            ...current,
                            contato: formatPhoneMask(e.target.value),
                          }))
                        }
                        className={fieldClass}
                        placeholder="(xx) xxxxx - xxxx"
                      />
                    </label>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block space-y-2">
                      <span className="text-xs tracking-wide text-eco-mist uppercase">
                        Entregador
                      </span>
                      <select
                        value={form.entregadorDefinido}
                        onChange={(e) =>
                          setForm((current) => ({
                            ...current,
                            entregadorDefinido: e.target.value,
                          }))
                        }
                        className={`${fieldClass} appearance-none`}
                      >
                        {(form.entregadorDefinido === "Luiz"
                          ? (["Luiz", ...ENTREGADOR_OPTIONS] as const)
                          : ENTREGADOR_OPTIONS
                        ).map((entregador) => (
                          <option
                            key={entregador}
                            value={entregador}
                            className="bg-eco-navy"
                          >
                            {entregador}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="block space-y-2">
                      <span className="text-xs tracking-wide text-eco-mist uppercase">
                        Número de Notas
                      </span>
                      <select
                        value={form.numeroNotas}
                        onChange={(e) =>
                          setForm((current) => ({
                            ...current,
                            numeroNotas: Number(e.target.value),
                          }))
                        }
                        className={`${fieldClass} appearance-none`}
                      >
                        {NUMERO_NOTAS_OPTIONS.map((numero) => (
                          <option
                            key={numero}
                            value={numero}
                            className="bg-eco-navy"
                          >
                            {numero}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <AnimatePresence mode="wait">
                    {error ? (
                      <motion.p
                        key="error"
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="text-sm text-red-300"
                      >
                        {error}
                      </motion.p>
                    ) : null}
                  </AnimatePresence>
                </div>

                <div className="shrink-0 border-t border-eco-border/60 bg-eco-navy-deep/80 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md sm:px-6 sm:pb-5">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    {isEdit ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={openRemoveConfirm}
                        className="rounded-xl border border-red-400/30 px-5 py-3 text-sm font-medium text-red-300 transition-colors duration-300 hover:border-red-400/50 hover:bg-red-500/10 disabled:opacity-50"
                      >
                        Remover
                      </button>
                    ) : (
                      <span className="hidden sm:block" />
                    )}

                    <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-row">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={onClose}
                        className="rounded-xl border border-eco-border px-5 py-3 text-sm font-medium text-eco-mist transition-colors duration-300 hover:border-white/25 hover:text-eco-white disabled:opacity-50"
                      >
                        Cancelar
                      </button>
                      <motion.button
                        type="submit"
                        disabled={busy}
                        whileHover={busy ? undefined : { scale: 1.015 }}
                        whileTap={busy ? undefined : { scale: 0.985 }}
                        className="rounded-xl bg-eco-lime px-5 py-3 text-sm font-semibold text-eco-navy-deep transition-colors duration-300 hover:bg-eco-lime-bright disabled:cursor-not-allowed disabled:opacity-70"
                      >
                        {saving ? "Salvando..." : "Confirmar"}
                      </motion.button>
                    </div>
                  </div>
                </div>
              </form>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <ConfirmRemoveModal
        open={confirmRemoveOpen}
        nome={form.nome.trim() || entrega?.nome || "esta entrega"}
        loading={removing}
        onCancel={() => setConfirmRemoveOpen(false)}
        onConfirm={() => {
          void handleRemove();
        }}
      />
    </>
  );
}
