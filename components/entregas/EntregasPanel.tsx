"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { FiFileText, FiMap, FiPlus } from "react-icons/fi";
import { HiSparkles } from "react-icons/hi2";
import useSWR from "swr";
import CupomImpressao from "@/components/entregas/CupomImpressao";
import DateRangePicker from "@/components/entregas/DateRangePicker";
import EntregaFormModal from "@/components/entregas/EntregaFormModal";
import EntregaListItem, {
  type EntregaListItemData,
} from "@/components/entregas/EntregaListItem";
import IconButton from "@/components/entregas/IconButton";
import { todayInputValue } from "@/lib/dates";
import { printWithMode } from "@/lib/printMode";

type EntregasApiResponse = {
  ok: boolean;
  message?: string;
  entregas?: EntregaListItemData[];
};

type EntregasPanelProps = {
  /** Página completa (/entregas) ou conteúdo compacto do sidebar admin. */
  variant?: "page" | "sidebar";
  /** Notifica o mapa admin quando a lista muda. */
  onEntregasChange?: (entregas: EntregaListItemData[]) => void;
  /**
   * Intervalo de revalidação automática via SWR (ms).
   * Exemplos: 30000 no admin, 60000 em /entregas. 0 desativa o polling.
   */
  refreshIntervalMs?: number;
};

async function fetchEntregasPeriod(url: string): Promise<EntregaListItemData[]> {
  const response = await fetch(url);
  const data = (await response.json()) as EntregasApiResponse;

  if (!response.ok || !data.ok) {
    throw new Error(data.message || "Não foi possível carregar as entregas.");
  }

  return data.entregas ?? [];
}

export default function EntregasPanel({
  variant = "page",
  onEntregasChange,
  refreshIntervalMs = 0,
}: EntregasPanelProps) {
  const router = useRouter();
  const compact = variant === "sidebar";
  const initialDay = todayInputValue();
  const [from, setFrom] = useState(initialDay);
  const [to, setTo] = useState(initialDay);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEntrega, setEditingEntrega] =
    useState<EntregaListItemData | null>(null);
  const [entregaParaImprimir, setEntregaParaImprimir] =
    useState<EntregaListItemData | null>(null);
  const [impressoEm, setImpressoEm] = useState<Date | null>(null);
  const [actionError, setActionError] = useState("");
  const rangeRef = useRef({ from: initialDay, to: initialDay });

  const swrKey = `/api/entregas?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`;

  const {
    data: entregas = [],
    error: swrError,
    isLoading,
    isValidating,
    mutate,
  } = useSWR<EntregaListItemData[]>(swrKey, fetchEntregasPeriod, {
    refreshInterval: refreshIntervalMs > 0 ? refreshIntervalMs : 0,
    revalidateOnFocus: true,
  });

  useEffect(() => {
    onEntregasChange?.(entregas);
  }, [entregas, onEntregasChange]);

  const entregasOrdenadas = useMemo(() => {
    const peso = (status: EntregaListItemData["status"]) => {
      if (status === "Andamento") return 0;
      if (status === "Pendente") return 1;
      if (status === "Cancelado") return 2;
      return 3; // Confirmado por último
    };

    return [...entregas].sort((a, b) => peso(a.status) - peso(b.status));
  }, [entregas]);

  function handleRangeChange(next: { from: string; to: string }) {
    if (
      next.from === rangeRef.current.from &&
      next.to === rangeRef.current.to
    ) {
      return;
    }

    rangeRef.current = next;
    setFrom(next.from);
    setTo(next.to);
  }

  const closeModal = useCallback(() => {
    setModalOpen(false);
    setEditingEntrega(null);
  }, []);

  const handleSaved = useCallback(() => {
    void mutate();
  }, [mutate]);

  async function patchEntrega(
    id: string,
    body: { status?: EntregaListItemData["status"]; entregadorDefinido?: string },
  ) {
    setUpdatingId(id);
    setActionError("");

    try {
      const response = await fetch(`/api/entregas/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await response.json();

      if (!response.ok || !data.ok) {
        setActionError(data.message || "Falha ao atualizar entrega.");
        return;
      }

      await mutate(
        (current) =>
          (current ?? []).map((item) =>
            item._id === id
              ? {
                  ...item,
                  ...(body.status ? { status: body.status } : {}),
                  ...(body.entregadorDefinido
                    ? { entregadorDefinido: body.entregadorDefinido }
                    : {}),
                }
              : item,
          ),
        { revalidate: true },
      );
    } catch {
      setActionError("Erro de conexão ao atualizar entrega.");
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleMarcarAndamento(id: string) {
    await patchEntrega(id, { status: "Andamento" });
  }

  async function handleChangeEntregador(
    id: string,
    entregador: "Marcos" | "Emanuel" | "Luiz",
  ) {
    await patchEntrega(id, { entregadorDefinido: entregador });
  }

  async function handleConfirm(id: string) {
    setConfirmingId(id);
    setActionError("");
    try {
      const response = await fetch(`/api/entregas/${id}/confirmar`, {
        method: "PATCH",
      });
      const data = await response.json();

      if (!response.ok || !data.ok) {
        setActionError(data.message || "Falha ao confirmar entrega.");
        return;
      }

      await mutate(
        (current) =>
          (current ?? []).map((item) =>
            item._id === id
              ? {
                  ...item,
                  status: "Confirmado" as const,
                  ...(data.entrega?.localizacao
                    ? { localizacao: data.entrega.localizacao }
                    : {}),
                }
              : item,
          ),
        { revalidate: true },
      );
    } catch {
      setActionError("Erro de conexão ao confirmar entrega.");
    } finally {
      setConfirmingId(null);
    }
  }

  function openCreateModal() {
    setEditingEntrega(null);
    setModalOpen(true);
  }

  function openEditModal(entrega: EntregaListItemData) {
    setEditingEntrega(entrega);
    setModalOpen(true);
  }

  function handlePrint(entrega: EntregaListItemData) {
    setEntregaParaImprimir(entrega);
    setImpressoEm(new Date());
    printWithMode("cupom", 100);
  }

  const loading = isLoading && entregas.length === 0;
  const error =
    actionError ||
    (swrError instanceof Error
      ? swrError.message
      : swrError
        ? "Erro de conexão ao buscar entregas."
        : "");

  const panelBody = (
    <>
      <motion.header
        initial={compact ? false : { opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className={
          compact
            ? "mb-3 flex shrink-0 flex-col gap-3 rounded-xl border border-eco-border bg-eco-navy-deep/40 p-3"
            : "mb-6 flex flex-col gap-5 rounded-2xl border border-eco-border bg-eco-glass/80 p-4 backdrop-blur-xl sm:mb-8 sm:p-5"
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p
              className={
                compact
                  ? "font-display text-lg font-bold tracking-[0.04em] uppercase"
                  : "font-display text-2xl font-bold tracking-[0.04em] uppercase sm:text-[1.7rem]"
              }
            >
              <span className="text-eco-white">Eco</span>
              <span className="text-eco-lime">Clean</span>
            </p>
            <p className="mt-0.5 text-[10px] tracking-[0.18em] text-eco-mist uppercase sm:text-xs">
              {compact ? "Painel · Admin" : "Entregas · Painel operacional"}
              {refreshIntervalMs > 0 && isValidating && !loading
                ? " · atualizando"
                : ""}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <IconButton label="Adicionar Entrega" onClick={openCreateModal}>
              <FiPlus />
            </IconButton>
            <IconButton
              label="Rota diária"
              onClick={() => router.push("/rota-diaria")}
            >
              <FiMap />
            </IconButton>
            <IconButton
              label="Relatório Entregas"
              onClick={() => router.push("/relatorios")}
            >
              <FiFileText />
            </IconButton>
          </div>
        </div>

        <DateRangePicker from={from} to={to} onChange={handleRangeChange} />
      </motion.header>

      <motion.section
        initial={compact ? false : { opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.12, duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className={
          compact
            ? "flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-eco-border bg-eco-navy-deep/35 p-3"
            : "flex flex-1 flex-col rounded-2xl border border-eco-border bg-eco-glass/50 p-4 backdrop-blur-xl sm:p-6"
        }
      >
        <div className="mb-3 flex shrink-0 items-end justify-between gap-3">
          <div>
            <h1
              className={
                compact
                  ? "font-display text-base font-semibold text-eco-white"
                  : "font-display text-xl font-semibold text-eco-white sm:text-2xl"
              }
            >
              Lista do período
            </h1>
            <p className="mt-1 text-xs text-eco-mist sm:text-sm">
              {loading
                ? "Carregando entregas..."
                : `${entregas.length} entrega${entregas.length === 1 ? "" : "s"} encontrada${entregas.length === 1 ? "" : "s"}`}
            </p>
          </div>
        </div>

        <AnimatePresence mode="wait">
          {error ? (
            <motion.p
              key="error"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="mb-3 shrink-0 text-sm text-red-300"
            >
              {error}
            </motion.p>
          ) : null}
        </AnimatePresence>

        <div
          className={
            compact
              ? "min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1 [-webkit-overflow-scrolling:touch]"
              : "min-h-[280px] flex-1"
          }
        >
          {loading ? (
            <div
              className={`flex flex-col items-center justify-center gap-3 text-eco-mist ${
                compact ? "h-40" : "h-full min-h-[280px]"
              }`}
            >
              <span className="h-8 w-8 animate-spin rounded-full border-2 border-eco-lime/30 border-t-eco-lime" />
              <span className="text-sm">Buscando no EcoClean...</span>
            </div>
          ) : entregas.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className={`flex flex-col items-center justify-center text-center ${
                compact ? "h-40 px-2" : "h-full min-h-[280px]"
              }`}
            >
              <p className="font-display text-base text-eco-white sm:text-lg">
                Nenhuma entrega neste período
              </p>
              <p className="mt-2 max-w-sm text-sm text-eco-mist">
                Ajuste as datas no topo ou adicione uma nova entrega.
              </p>
            </motion.div>
          ) : (
            <ul>
              <AnimatePresence initial={false}>
                {entregasOrdenadas.map((entrega, index) => (
                  <EntregaListItem
                    key={entrega._id}
                    entrega={entrega}
                    index={index}
                    confirming={confirmingId === entrega._id}
                    updating={updatingId === entrega._id}
                    onConfirm={handleConfirm}
                    onMarcarAndamento={handleMarcarAndamento}
                    onChangeEntregador={handleChangeEntregador}
                    onEdit={openEditModal}
                    onPrint={handlePrint}
                  />
                ))}
              </AnimatePresence>
            </ul>
          )}
        </div>
      </motion.section>

      <EntregaFormModal
        open={modalOpen}
        entrega={editingEntrega}
        onClose={closeModal}
        onSaved={handleSaved}
      />

      {entregaParaImprimir && impressoEm ? (
        <CupomImpressao
          entrega={entregaParaImprimir}
          impressoEm={impressoEm}
        />
      ) : null}
    </>
  );

  if (compact) {
    return <div className="flex h-full min-h-0 flex-col">{panelBody}</div>;
  }

  return (
    <div className="relative min-h-dvh overflow-hidden">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_15%_0%,rgba(118,188,33,0.16),transparent_42%),radial-gradient(ellipse_at_90%_10%,rgba(30,61,114,0.55),transparent_40%),linear-gradient(165deg,#0c1a36_0%,#162d59_48%,#0c1a36_100%)]" />
      <div className="animate-ambient pointer-events-none absolute top-24 -left-20 h-64 w-64 rounded-full bg-eco-lime/10 blur-3xl" />
      <HiSparkles className="animate-float-spark pointer-events-none absolute top-[12%] right-[10%] text-eco-white/30" />

      <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-5xl flex-col px-4 py-6 sm:px-6 sm:py-8">
        {panelBody}
      </div>
    </div>
  );
}
