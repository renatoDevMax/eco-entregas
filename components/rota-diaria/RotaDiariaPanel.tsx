"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FiChevronDown, FiMapPin } from "react-icons/fi";
import useSWR from "swr";
import { formatBrDate, todayInputValue } from "@/lib/dates";

const MESES = [
  { value: 1, label: "Janeiro" },
  { value: 2, label: "Fevereiro" },
  { value: 3, label: "Março" },
  { value: 4, label: "Abril" },
  { value: 5, label: "Maio" },
  { value: 6, label: "Junho" },
  { value: 7, label: "Julho" },
  { value: 8, label: "Agosto" },
  { value: 9, label: "Setembro" },
  { value: 10, label: "Outubro" },
  { value: 11, label: "Novembro" },
  { value: 12, label: "Dezembro" },
] as const;

export type HistoricoPonto = {
  _id: string;
  usuarioID: string;
  nomeUsuario: string;
  data: string;
  timestamp: string;
  coordenada: { latitude: number; longitude: number };
};

type DiaHistorico = {
  data: string;
  total: number;
  pontos: HistoricoPonto[];
};

type MonthHistoryResponse = {
  success: boolean;
  message?: string;
  dias?: DiaHistorico[];
};

const fieldClass =
  "w-full rounded-xl border border-eco-border bg-eco-navy-deep/55 px-3 py-2.5 text-sm text-eco-white outline-none transition-colors focus:border-eco-lime/60";

/** Referências estáveis — evita loop de setState no efeito de sincronização. */
const EMPTY_DIAS: DiaHistorico[] = [];
const EMPTY_PONTOS: HistoricoPonto[] = [];

async function fetchMonthHistory(url: string): Promise<DiaHistorico[]> {
  const response = await fetch(url);
  const data = (await response.json()) as MonthHistoryResponse;

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Não foi possível carregar o histórico.");
  }

  return data.dias ?? [];
}

function formatHora(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

type RotaDiariaPanelProps = {
  /** Envia ao mapa os pontos do dia marcado (ou vazio ao desmarcar). */
  onRotaChange?: (pontos: HistoricoPonto[]) => void;
  /** Centraliza suavemente o mapa no ponto clicado. */
  onPontoClick?: (ponto: HistoricoPonto) => void;
};

export default function RotaDiariaPanel({
  onRotaChange,
  onPontoClick,
}: RotaDiariaPanelProps) {
  const now = useMemo(() => new Date(), []);
  const hoje = useMemo(() => todayInputValue(), []);
  const [mes, setMes] = useState(now.getMonth() + 1);
  const [ano, setAno] = useState(now.getFullYear());
  const [openDay, setOpenDay] = useState<string | null>(null);
  const [diaSelecionado, setDiaSelecionado] = useState<string | null>(hoje);

  const swrKey = `/api/location/history/month?ano=${ano}&mes=${mes}`;
  const onRotaChangeRef = useRef(onRotaChange);
  const ultimaRotaKeyRef = useRef<string>("");

  onRotaChangeRef.current = onRotaChange;

  const { data, error, isLoading, isValidating } = useSWR(
    swrKey,
    fetchMonthHistory,
    {
      revalidateOnFocus: true,
    },
  );

  // Nunca use `data = []` inline: isso cria um array novo a cada render e dispara loop.
  const dias = data ?? EMPTY_DIAS;

  const diasComRota = useMemo(
    () => dias.filter((dia) => dia.total > 0),
    [dias],
  );

  const totalPontos = useMemo(
    () => diasComRota.reduce((acc, dia) => acc + dia.total, 0),
    [diasComRota],
  );

  const pontosSelecionados = useMemo(() => {
    if (!diaSelecionado) return EMPTY_PONTOS;
    return (
      diasComRota.find((dia) => dia.data === diaSelecionado)?.pontos ??
      EMPTY_PONTOS
    );
  }, [diaSelecionado, diasComRota]);

  useEffect(() => {
    const key = `${diaSelecionado ?? ""}:${pontosSelecionados
      .map((ponto) => ponto._id)
      .join(",")}`;

    if (key === ultimaRotaKeyRef.current) return;
    ultimaRotaKeyRef.current = key;
    onRotaChangeRef.current?.(pontosSelecionados);
  }, [diaSelecionado, pontosSelecionados]);

  function selecionarDia(data: string) {
    // Seleção única: marcar outro dia substitui o anterior.
    setDiaSelecionado((current) => (current === data ? null : data));
  }

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      <div className="shrink-0 space-y-3 rounded-xl border border-eco-border bg-eco-navy-deep/40 p-3">
        <div>
          <p className="font-display text-lg font-bold tracking-[0.04em] uppercase">
            <span className="text-eco-white">Eco</span>
            <span className="text-eco-lime">Clean</span>
          </p>
          <p className="mt-0.5 text-[10px] tracking-[0.18em] text-eco-mist uppercase">
            Rota diária · Histórico
            {isValidating && !isLoading ? " · atualizando" : ""}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <label className="block space-y-1.5">
            <span className="text-[10px] tracking-[0.16em] text-eco-mist uppercase">
              Mês
            </span>
            <select
              value={mes}
              onChange={(event) => {
                setMes(Number(event.target.value));
                setOpenDay(null);
              }}
              className={`${fieldClass} appearance-none`}
            >
              {MESES.map((item) => (
                <option key={item.value} value={item.value} className="bg-eco-navy">
                  {item.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="text-[10px] tracking-[0.16em] text-eco-mist uppercase">
              Ano
            </span>
            <input
              type="number"
              min={2000}
              max={2100}
              value={ano}
              onChange={(event) => {
                const next = Number(event.target.value);
                if (!Number.isFinite(next)) return;
                setAno(next);
                setOpenDay(null);
              }}
              className={`${fieldClass} tabular-nums`}
            />
          </label>
        </div>

        <p className="text-xs text-eco-mist">
          {isLoading
            ? "Carregando histórico..."
            : `${diasComRota.length} dia(s) com rota · ${totalPontos} ponto(s)`}
        </p>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain rounded-xl border border-eco-border bg-eco-navy-deep/35 p-2 [-webkit-overflow-scrolling:touch]">
        {error ? (
          <p className="px-2 py-4 text-sm text-red-300">
            {error instanceof Error
              ? error.message
              : "Erro ao carregar o histórico."}
          </p>
        ) : isLoading ? (
          <div className="flex h-40 flex-col items-center justify-center gap-3 text-eco-mist">
            <span className="h-7 w-7 animate-spin rounded-full border-2 border-eco-lime/30 border-t-eco-lime" />
            <span className="text-sm">Buscando rotas do mês...</span>
          </div>
        ) : diasComRota.length === 0 ? (
          <div className="flex h-40 flex-col items-center justify-center px-4 text-center">
            <p className="text-sm text-eco-white">Nenhuma rota neste mês</p>
            <p className="mt-1 text-xs text-eco-mist">
              Só dias com coordenadas registradas aparecem na lista.
            </p>
          </div>
        ) : (
          <ul className="space-y-1">
            {diasComRota.map((dia) => {
              const aberto = openDay === dia.data;
              const selecionado = diaSelecionado === dia.data;

              return (
                <li
                  key={dia.data}
                  className={`overflow-hidden rounded-lg transition-colors ${
                    selecionado ? "bg-eco-lime/10 ring-1 ring-eco-lime/35" : ""
                  }`}
                >
                  <div className="flex items-center gap-1 pr-2">
                    <label
                      className="flex shrink-0 items-center justify-center px-2 py-3"
                      onClick={(event) => event.stopPropagation()}
                    >
                      <input
                        type="checkbox"
                        checked={selecionado}
                        onChange={() => selecionarDia(dia.data)}
                        aria-label={`Traçar rota de ${formatBrDate(dia.data)}`}
                        className="h-4 w-4 cursor-pointer rounded border-eco-border accent-eco-lime"
                      />
                    </label>

                    <button
                      type="button"
                      aria-expanded={aberto}
                      onClick={() =>
                        setOpenDay((current) =>
                          current === dia.data ? null : dia.data,
                        )
                      }
                      className="flex min-w-0 flex-1 items-center justify-between gap-3 py-3 pr-1 text-left transition-colors hover:bg-eco-glass/50"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-eco-white">
                          {formatBrDate(dia.data)}
                        </p>
                        <p className="mt-0.5 text-[11px] text-eco-mist">
                          {dia.total} ponto{dia.total === 1 ? "" : "s"}
                        </p>
                      </div>

                      <motion.span
                        animate={{ rotate: aberto ? 180 : 0 }}
                        transition={{ duration: 0.2 }}
                        className="shrink-0 text-eco-mist"
                      >
                        <FiChevronDown size={18} />
                      </motion.span>
                    </button>
                  </div>

                  <AnimatePresence initial={false}>
                    {aberto ? (
                      <motion.div
                        key="conteudo"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden"
                      >
                        <div className="space-y-2 border-t border-eco-border/50 px-3 pt-2 pb-3 pl-10">
                          {dia.pontos.map((ponto, index) => (
                            <button
                              type="button"
                              key={ponto._id}
                              onClick={() => onPontoClick?.(ponto)}
                              className="w-full rounded-lg border border-eco-border/50 bg-eco-navy-deep/50 px-3 py-2 text-left transition-colors hover:border-eco-lime/45 hover:bg-eco-lime/10 focus-visible:border-eco-lime focus-visible:outline-none"
                            >
                              <div className="flex items-start gap-2">
                                <FiMapPin
                                  className="mt-0.5 shrink-0 text-eco-lime"
                                  size={14}
                                />
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs font-medium text-eco-white">
                                    #{index + 1} · {formatHora(ponto.timestamp)}
                                  </p>
                                  <p className="mt-0.5 font-mono text-[11px] text-eco-mist break-all">
                                    {ponto.coordenada.latitude.toFixed(6)},{" "}
                                    {ponto.coordenada.longitude.toFixed(6)}
                                  </p>
                                </div>
                              </div>
                            </button>
                          ))}
                        </div>
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
