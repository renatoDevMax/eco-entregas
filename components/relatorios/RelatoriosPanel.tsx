"use client";

import { useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useRouter } from "next/navigation";
import {
  FiArrowLeft,
  FiCheckCircle,
  FiClock,
  FiFileText,
  FiPackage,
  FiPrinter,
  FiUser,
  FiXCircle,
} from "react-icons/fi";
import { HiSparkles } from "react-icons/hi2";
import useSWR from "swr";
import DateRangePicker from "@/components/entregas/DateRangePicker";
import type { EntregaListItemData } from "@/components/entregas/EntregaListItem";
import RelatorioImpressao from "@/components/relatorios/RelatorioImpressao";
import {
  dateToInputValue,
  formatBrDate,
  todayInputValue,
} from "@/lib/dates";
import { printWithMode } from "@/lib/printMode";

type EntregasApiResponse = {
  ok: boolean;
  message?: string;
  entregas?: EntregaListItemData[];
};

type DayGroup = {
  data: string;
  entregas: EntregaListItemData[];
  totais: {
    total: number;
    pendente: number;
    confirmado: number;
    cancelado: number;
    notas: number;
  };
};

type EntregadorFiltro = "Marcos" | "Emanuel" | "Luiz";

async function fetchEntregasPeriod(url: string): Promise<EntregaListItemData[]> {
  const response = await fetch(url);
  const data = (await response.json()) as EntregasApiResponse;

  if (!response.ok || !data.ok) {
    throw new Error(data.message || "Não foi possível carregar as entregas.");
  }

  return data.entregas ?? [];
}

function countByStatus(entregas: EntregaListItemData[]) {
  return entregas.reduce(
    (acc, item) => {
      acc.total += 1;
      if (item.status === "Pendente") acc.pendente += 1;
      if (item.status === "Confirmado") acc.confirmado += 1;
      if (item.status === "Cancelado") acc.cancelado += 1;
      acc.notas += typeof item.numeroNotas === "number" ? item.numeroNotas : 0;
      return acc;
    },
    { total: 0, pendente: 0, confirmado: 0, cancelado: 0, notas: 0 },
  );
}

function statusTone(status: EntregaListItemData["status"]) {
  if (status === "Confirmado") return "text-eco-lime";
  if (status === "Cancelado") return "text-red-300";
  if (status === "Andamento") return "text-amber-300";
  return "text-sky-300";
}

export default function RelatoriosPanel() {
  const router = useRouter();
  const initialDay = todayInputValue();
  const [from, setFrom] = useState(initialDay);
  const [to, setTo] = useState(initialDay);
  const [geradoEm, setGeradoEm] = useState(() => new Date());
  const [filtroMarcos, setFiltroMarcos] = useState(false);
  const [filtroEmanuel, setFiltroEmanuel] = useState(false);
  const [filtroLuiz, setFiltroLuiz] = useState(false);
  const rangeRef = useRef({ from: initialDay, to: initialDay });

  const swrKey = `/api/entregas?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`;

  const {
    data: entregas = [],
    error: swrError,
    isLoading,
    isValidating,
  } = useSWR<EntregaListItemData[]>(swrKey, fetchEntregasPeriod, {
    refreshInterval: 60000,
    revalidateOnFocus: true,
  });

  const entregasFiltradas = useMemo(() => {
    const ativos: EntregadorFiltro[] = [];
    if (filtroMarcos) ativos.push("Marcos");
    if (filtroEmanuel) ativos.push("Emanuel");
    if (filtroLuiz) ativos.push("Luiz");

    if (ativos.length === 0) return entregas;

    return entregas.filter((entrega) =>
      ativos.includes(
        (entrega.entregadorDefinido?.trim() || "") as EntregadorFiltro,
      ),
    );
  }, [entregas, filtroMarcos, filtroEmanuel, filtroLuiz]);

  function handleVoltar() {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
      return;
    }

    // Fallback se a página foi aberta direto (sem histórico)
    const referrer = typeof document !== "undefined" ? document.referrer : "";
    if (referrer.includes("/admin")) {
      router.push("/admin");
      return;
    }
    router.push("/entregas");
  }

  function handleImprimirRelatorio() {
    setGeradoEm(new Date());
    printWithMode("relatorio", 120);
  }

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

  const gruposPorDia = useMemo(() => {
    const map = new Map<string, EntregaListItemData[]>();

    for (const entrega of entregasFiltradas) {
      const day = dateToInputValue(entrega.data);
      const list = map.get(day) ?? [];
      list.push(entrega);
      map.set(day, list);
    }

    const groups: DayGroup[] = [...map.entries()]
      .sort(([a], [b]) => (a < b ? 1 : a > b ? -1 : 0))
      .map(([data, items]) => {
        const ordered = [...items].sort((a, b) =>
          a.nome.localeCompare(b.nome, "pt-BR"),
        );
        return {
          data,
          entregas: ordered,
          totais: countByStatus(ordered),
        };
      });

    return groups;
  }, [entregasFiltradas]);

  const resumoGeral = useMemo(
    () => countByStatus(entregasFiltradas),
    [entregasFiltradas],
  );

  const loading = isLoading && entregas.length === 0;
  const error =
    swrError instanceof Error
      ? swrError.message
      : swrError
        ? "Erro de conexão ao buscar entregas."
        : "";

  return (
    <div className="relative min-h-dvh overflow-hidden">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_15%_0%,rgba(118,188,33,0.16),transparent_42%),radial-gradient(ellipse_at_90%_10%,rgba(30,61,114,0.55),transparent_40%),linear-gradient(165deg,#0c1a36_0%,#162d59_48%,#0c1a36_100%)]" />
      <div className="animate-ambient pointer-events-none absolute top-24 -left-20 h-64 w-64 rounded-full bg-eco-lime/10 blur-3xl" />
      <HiSparkles className="animate-float-spark pointer-events-none absolute top-[12%] right-[10%] text-eco-white/30" />

      <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-5xl flex-col px-4 py-6 sm:px-6 sm:py-8">
        <motion.header
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="mb-6 flex flex-col gap-5 rounded-2xl border border-eco-border bg-eco-glass/80 p-4 backdrop-blur-xl sm:mb-8 sm:p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-display text-2xl font-bold tracking-[0.04em] uppercase sm:text-[1.7rem]">
                <span className="text-eco-white">Eco</span>
                <span className="text-eco-lime">Clean</span>
              </p>
              <p className="mt-0.5 text-[10px] tracking-[0.18em] text-eco-mist uppercase sm:text-xs">
                Relatórios · Entregas por dia
                {isValidating && !loading ? " · atualizando" : ""}
              </p>
            </div>

            <div className="flex flex-col items-stretch gap-2 sm:items-end">
              <button
                type="button"
                onClick={handleVoltar}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-eco-border bg-eco-glass px-3.5 py-2.5 text-sm text-eco-mist transition-colors duration-300 hover:border-eco-lime/45 hover:text-eco-lime"
              >
                <FiArrowLeft />
                Voltar
              </button>
              <button
                type="button"
                onClick={handleImprimirRelatorio}
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-eco-lime/40 bg-eco-lime/15 px-3.5 py-2.5 text-sm font-medium text-eco-lime transition-colors duration-300 hover:border-eco-lime/60 hover:bg-eco-lime/25 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <FiPrinter />
                Imprimir
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <DateRangePicker from={from} to={to} onChange={handleRangeChange} />

            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 text-[10px] tracking-[0.16em] text-eco-mist uppercase">
                Entregador
              </span>
              <button
                type="button"
                aria-pressed={filtroMarcos}
                onClick={() => setFiltroMarcos((current) => !current)}
                className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm font-medium transition-colors duration-300 ${
                  filtroMarcos
                    ? "border-eco-lime/50 bg-eco-lime/20 text-eco-lime"
                    : "border-eco-border bg-eco-glass text-eco-mist hover:border-eco-lime/40 hover:text-eco-lime"
                }`}
              >
                <FiUser size={14} />
                Marcos
              </button>
              <button
                type="button"
                aria-pressed={filtroEmanuel}
                onClick={() => setFiltroEmanuel((current) => !current)}
                className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm font-medium transition-colors duration-300 ${
                  filtroEmanuel
                    ? "border-eco-lime/50 bg-eco-lime/20 text-eco-lime"
                    : "border-eco-border bg-eco-glass text-eco-mist hover:border-eco-lime/40 hover:text-eco-lime"
                }`}
              >
                <FiUser size={14} />
                Emanuel
              </button>
              <button
                type="button"
                aria-pressed={filtroLuiz}
                onClick={() => setFiltroLuiz((current) => !current)}
                className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm font-medium transition-colors duration-300 ${
                  filtroLuiz
                    ? "border-eco-lime/50 bg-eco-lime/20 text-eco-lime"
                    : "border-eco-border bg-eco-glass text-eco-mist hover:border-eco-lime/40 hover:text-eco-lime"
                }`}
              >
                <FiUser size={14} />
                Luiz
              </button>
            </div>
          </div>
        </motion.header>

        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08, duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="mb-6 grid grid-cols-2 gap-3 sm:mb-8 sm:grid-cols-4"
        >
          <ResumoStat
            icon={<FiPackage />}
            label="Total"
            value={resumoGeral.total}
          />
          <ResumoStat
            icon={<FiClock />}
            label="Pendentes"
            value={resumoGeral.pendente}
            tone="sky"
          />
          <ResumoStat
            icon={<FiCheckCircle />}
            label="Confirmadas"
            value={resumoGeral.confirmado}
            tone="lime"
          />
          <ResumoStat
            icon={<FiXCircle />}
            label="Canceladas"
            value={resumoGeral.cancelado}
            tone="danger"
          />
        </motion.section>

        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.14, duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-1 flex-col rounded-2xl border border-eco-border bg-eco-glass/50 p-4 backdrop-blur-xl sm:p-6"
        >
          <div className="mb-4 flex items-end justify-between gap-3">
            <div>
              <h1 className="font-display text-xl font-semibold text-eco-white sm:text-2xl">
                Acompanhamento diário
              </h1>
              <p className="mt-1 text-xs text-eco-mist sm:text-sm">
                {loading
                  ? "Carregando entregas..."
                  : `${gruposPorDia.length} dia${gruposPorDia.length === 1 ? "" : "s"} · ${resumoGeral.total} entrega${resumoGeral.total === 1 ? "" : "s"} · ${resumoGeral.notas} nota${resumoGeral.notas === 1 ? "" : "s"}`}
              </p>
            </div>
            <FiFileText className="hidden text-eco-lime/70 sm:block" size={22} />
          </div>

          <AnimatePresence mode="wait">
            {error ? (
              <motion.p
                key="error"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="mb-3 text-sm text-red-300"
              >
                {error}
              </motion.p>
            ) : null}
          </AnimatePresence>

          {loading ? (
            <div className="flex min-h-[280px] flex-col items-center justify-center gap-3 text-eco-mist">
              <span className="h-8 w-8 animate-spin rounded-full border-2 border-eco-lime/30 border-t-eco-lime" />
              <span className="text-sm">Montando relatório...</span>
            </div>
          ) : gruposPorDia.length === 0 ? (
            <div className="flex min-h-[280px] flex-col items-center justify-center text-center">
              <p className="font-display text-base text-eco-white sm:text-lg">
                Nenhuma entrega no período
              </p>
              <p className="mt-2 max-w-sm text-sm text-eco-mist">
                Ajuste as datas no topo para visualizar o histórico diário.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {gruposPorDia.map((grupo, index) => (
                <motion.div
                  key={grupo.data}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    delay: Math.min(index * 0.04, 0.28),
                    duration: 0.4,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="border-t border-eco-border/70 pt-5 first:border-t-0 first:pt-0"
                >
                  <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
                    <div>
                      <p className="text-[10px] tracking-[0.18em] text-eco-mist uppercase">
                        Dia
                      </p>
                      <h2 className="font-display text-lg font-semibold text-eco-white sm:text-xl">
                        {formatBrDate(grupo.data)}
                      </h2>
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-eco-mist sm:text-sm">
                      <span>{grupo.totais.total} entrega(s)</span>
                      <span className="text-sky-300">
                        {grupo.totais.pendente} pend.
                      </span>
                      <span className="text-eco-lime">
                        {grupo.totais.confirmado} conf.
                      </span>
                      <span className="text-red-300">
                        {grupo.totais.cancelado} canc.
                      </span>
                      {grupo.totais.notas > 0 ? (
                        <span>{grupo.totais.notas} nota(s)</span>
                      ) : null}
                    </div>
                  </div>

                  <ul className="divide-y divide-eco-border/50">
                    {grupo.entregas.map((entrega) => (
                      <li
                        key={entrega._id}
                        className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                      >
                        <div className="min-w-0">
                          <p
                            className={`truncate font-medium ${
                              entrega.status === "Confirmado"
                                ? "text-eco-mist/80 line-through decoration-eco-mist/70"
                                : "text-eco-white"
                            }`}
                          >
                            {entrega.nome}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-eco-mist sm:text-sm">
                            {entrega.descricao?.trim() ||
                              "Sem descrição adicional"}
                          </p>
                        </div>

                        <div className="flex shrink-0 flex-wrap items-center gap-3 text-xs sm:justify-end sm:text-sm">
                          {entrega.entregadorDefinido ? (
                            <span className="inline-flex items-center gap-1.5 text-eco-mist">
                              <FiUser className="text-eco-lime" />
                              {entrega.entregadorDefinido}
                            </span>
                          ) : null}
                          {typeof entrega.numeroNotas === "number" ? (
                            <span className="text-eco-mist">
                              {entrega.numeroNotas} nota
                              {entrega.numeroNotas === 1 ? "" : "s"}
                            </span>
                          ) : null}
                          <span
                            className={`font-medium tracking-wide ${statusTone(entrega.status)}`}
                          >
                            {entrega.status}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                </motion.div>
              ))}
            </div>
          )}
        </motion.section>
      </div>

      <RelatorioImpressao
        from={from}
        to={to}
        geradoEm={geradoEm}
        resumo={resumoGeral}
        grupos={gruposPorDia}
      />
    </div>
  );
}

function ResumoStat({
  icon,
  label,
  value,
  tone = "default",
}: {
  icon: ReactNode;
  label: string;
  value: number;
  tone?: "default" | "sky" | "lime" | "danger";
}) {
  const tones = {
    default: "text-eco-white",
    sky: "text-sky-300",
    lime: "text-eco-lime",
    danger: "text-red-300",
  };

  return (
    <div className="rounded-2xl border border-eco-border bg-eco-glass/70 px-3.5 py-3 backdrop-blur-xl sm:px-4 sm:py-4">
      <div className="mb-2 flex items-center gap-2 text-eco-mist">
        <span className="text-eco-lime">{icon}</span>
        <span className="text-[10px] tracking-[0.16em] uppercase">{label}</span>
      </div>
      <p
        className={`font-display text-2xl font-semibold tabular-nums sm:text-3xl ${tones[tone]}`}
      >
        {value}
      </p>
    </div>
  );
}
