import { NextResponse } from "next/server";
import { del } from "@vercel/blob";
import { connectDB } from "@/lib/mongodb";
import { dayBounds } from "@/lib/dates";
import { isValidPhone } from "@/lib/phone";
import { EntregaModel } from "@/models/Entrega";

export const runtime = "nodejs";

const STATUS_VALUES = ["Pendente", "Confirmado", "Cancelado"] as const;
const ENTREGADORES = ["Marcos", "Luiz"] as const;
const NUMERO_NOTAS_VALUES = [1, 2, 3, 4, 5] as const;

function parseEntregadorDefinido(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  return (ENTREGADORES as readonly string[]).includes(trimmed)
    ? trimmed
    : undefined;
}

function parseNumeroNotas(value: unknown): number | undefined {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isInteger(n)) return undefined;
  return (NUMERO_NOTAS_VALUES as readonly number[]).includes(n) ? n : undefined;
}

type Params = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: Params) {
  try {
    const { id } = await params;
    if (!id) {
      return NextResponse.json(
        { ok: false, message: "ID inválido." },
        { status: 400 },
      );
    }

    const body = await request.json();
    const dataStr = typeof body.data === "string" ? body.data : "";
    const nome = typeof body.nome === "string" ? body.nome.trim() : "";
    const descricao =
      typeof body.descricao === "string" ? body.descricao.trim() : "";
    const status = (STATUS_VALUES as readonly string[]).includes(body.status)
      ? body.status
      : "Pendente";
    const contato =
      typeof body.contato === "string" ? body.contato.trim() : "";
    const entregadorDefinido =
      parseEntregadorDefinido(body.entregadorDefinido) ?? "Luiz";
    const numeroNotas = parseNumeroNotas(body.numeroNotas) ?? 1;

    if (!dataStr || !nome) {
      return NextResponse.json(
        { ok: false, message: "Data e nome são obrigatórios." },
        { status: 400 },
      );
    }

    if (!isValidPhone(contato)) {
      return NextResponse.json(
        { ok: false, message: "Contato inválido. Use DDD + 8 ou 9 dígitos." },
        { status: 400 },
      );
    }

    await connectDB();

    const entrega = await EntregaModel.findByIdAndUpdate(
      id,
      {
        data: dayBounds(dataStr),
        nome,
        descricao,
        status,
        contato,
        entregadorDefinido,
        numeroNotas,
      },
      { new: true },
    ).lean();

    if (!entrega) {
      return NextResponse.json(
        { ok: false, message: "Entrega não encontrada." },
        { status: 404 },
      );
    }

    return NextResponse.json({
      ok: true,
      entrega: { ...entrega, _id: String(entrega._id) },
    });
  } catch (error) {
    console.error("Erro ao atualizar entrega:", error);
    return NextResponse.json(
      { ok: false, message: "Erro ao atualizar entrega." },
      { status: 500 },
    );
  }
}

export async function DELETE(_request: Request, { params }: Params) {
  try {
    const { id } = await params;
    if (!id) {
      return NextResponse.json(
        { ok: false, message: "ID inválido." },
        { status: 400 },
      );
    }

    await connectDB();

    const entrega = await EntregaModel.findByIdAndDelete(id).lean<{
      _id: unknown;
      foto?: { pathname?: string };
    }>();

    if (!entrega) {
      return NextResponse.json(
        { ok: false, message: "Entrega não encontrada." },
        { status: 404 },
      );
    }

    // Sem isso o arquivo ficaria órfão no Blob após a entrega sumir do banco.
    if (entrega.foto?.pathname) {
      try {
        await del(entrega.foto.pathname);
      } catch (error) {
        console.error("Erro ao remover foto do Blob:", entrega.foto.pathname, error);
      }
    }

    return NextResponse.json({
      ok: true,
      id: String(entrega._id),
    });
  } catch (error) {
    console.error("Erro ao remover entrega:", error);
    return NextResponse.json(
      { ok: false, message: "Erro ao remover entrega." },
      { status: 500 },
    );
  }
}
