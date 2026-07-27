import type { EntregaListItemData } from "@/components/entregas/EntregaListItem";

type CupomImpressaoProps = {
  entrega: EntregaListItemData;
  impressoEm: Date;
};

function formatDateTime(value: Date) {
  return value.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export default function CupomImpressao({
  entrega,
  impressoEm,
}: CupomImpressaoProps) {
  const contato = entrega.contato?.trim();
  const descricao = entrega.descricao?.trim();

  return (
    <div id="cupom-impressao">
      <p className="cupom-titulo">INFORMAÇÕES DA ENTREGA</p>
      <hr className="cupom-linha" />

      <p className="cupom-label">Cliente / Entrega</p>
      <p className="cupom-nome">{entrega.nome}</p>

      <p className="cupom-label">Contato / Telefone</p>
      <p className="cupom-valor">{contato || "—"}</p>

      <p className="cupom-label">Descrição</p>
      <p className="cupom-valor">{descricao || "Sem informações adicionais"}</p>

      <hr className="cupom-linha" />
      <p className="cupom-rodape">{formatDateTime(impressoEm)}</p>
    </div>
  );
}
