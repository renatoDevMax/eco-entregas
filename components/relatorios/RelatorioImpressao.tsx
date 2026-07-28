import type { EntregaListItemData } from "@/components/entregas/EntregaListItem";
import { formatBrDate } from "@/lib/dates";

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

type RelatorioImpressaoProps = {
  from: string;
  to: string;
  geradoEm: Date;
  resumo: {
    total: number;
    pendente: number;
    confirmado: number;
    cancelado: number;
    notas: number;
  };
  grupos: DayGroup[];
};

function formatDateTime(value: Date) {
  return value.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function RelatorioImpressao({
  from,
  to,
  geradoEm,
  resumo,
  grupos,
}: RelatorioImpressaoProps) {
  const periodo =
    from === to
      ? formatBrDate(from)
      : `${formatBrDate(from)} — ${formatBrDate(to)}`;

  return (
    <div id="relatorio-impressao">
      <header className="rel-header">
        <div className="rel-brand">
          <p className="rel-brand-name">
            <span>Eco</span>
            <span className="rel-brand-accent">Clean</span>
          </p>
          <p className="rel-brand-sub">Relatório operacional de entregas</p>
        </div>
        <div className="rel-meta">
          <p>
            <strong>Período</strong>
            <span>{periodo}</span>
          </p>
          <p>
            <strong>Gerado em</strong>
            <span>{formatDateTime(geradoEm)}</span>
          </p>
        </div>
      </header>

      <section className="rel-resumo">
        <div className="rel-stat">
          <span className="rel-stat-label">Total</span>
          <span className="rel-stat-value">{resumo.total}</span>
        </div>
        <div className="rel-stat">
          <span className="rel-stat-label">Pendentes</span>
          <span className="rel-stat-value">{resumo.pendente}</span>
        </div>
        <div className="rel-stat">
          <span className="rel-stat-label">Confirmadas</span>
          <span className="rel-stat-value">{resumo.confirmado}</span>
        </div>
        <div className="rel-stat">
          <span className="rel-stat-label">Canceladas</span>
          <span className="rel-stat-value">{resumo.cancelado}</span>
        </div>
        <div className="rel-stat">
          <span className="rel-stat-label">Notas</span>
          <span className="rel-stat-value">{resumo.notas}</span>
        </div>
      </section>

      {grupos.length === 0 ? (
        <p className="rel-empty">Nenhuma entrega no período selecionado.</p>
      ) : (
        grupos.map((grupo) => (
          <section key={grupo.data} className="rel-day">
            <div className="rel-day-head">
              <h2>{formatBrDate(grupo.data)}</h2>
              <p>
                {grupo.totais.total} entrega(s) · {grupo.totais.pendente} pend. ·{" "}
                {grupo.totais.confirmado} conf. · {grupo.totais.cancelado} canc.
                {grupo.totais.notas > 0
                  ? ` · ${grupo.totais.notas} nota(s)`
                  : ""}
              </p>
            </div>

            <table className="rel-table">
              <thead>
                <tr>
                  <th>Cliente / Entrega</th>
                  <th>Contato</th>
                  <th>Entregador</th>
                  <th>Notas</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {grupo.entregas.map((entrega) => (
                  <tr key={entrega._id}>
                    <td>
                      <strong>{entrega.nome}</strong>
                      {entrega.descricao?.trim() ? (
                        <span className="rel-desc">
                          {entrega.descricao.trim()}
                        </span>
                      ) : null}
                    </td>
                    <td>{entrega.contato?.trim() || "—"}</td>
                    <td>{entrega.entregadorDefinido?.trim() || "—"}</td>
                    <td>
                      {typeof entrega.numeroNotas === "number"
                        ? entrega.numeroNotas
                        : "—"}
                    </td>
                    <td>
                      <span
                        className={`rel-status rel-status-${entrega.status.toLowerCase()}`}
                      >
                        {entrega.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        ))
      )}

      <footer className="rel-footer">
        EcoEntregas · EcoClean — documento gerado automaticamente
      </footer>
    </div>
  );
}
