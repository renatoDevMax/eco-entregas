import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { dayBounds } from "@/lib/dates";
import { isValidPhone } from "@/lib/phone";
import { EntregaModel } from "@/models/Entrega";

export const runtime = "nodejs";

const STATUS_VALUES = ["Pendente", "Confirmado", "Cancelado", "Andamento"] as const;
const ENTREGADORES = ["Marcos", "Emanuel", "Luiz"] as const;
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

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const from = searchParams.get("from");
    const to = searchParams.get("to");
    const statusParam = searchParams.get("status");
    const statusFilter =
      statusParam && STATUS_VALUES.includes(statusParam as (typeof STATUS_VALUES)[number])
        ? (statusParam as (typeof STATUS_VALUES)[number])
        : null;

    if (!from || !to) {
      return NextResponse.json(
        { ok: false, message: "Informe as datas from e to." },
        { status: 400 },
      );
    }

    await connectDB();

    const start = dayBounds(from);
    const end = dayBounds(to, true);

    if (start > end) {
      return NextResponse.json(
        { ok: false, message: "A data inicial não pode ser maior que a final." },
        { status: 400 },
      );
    }

    const query: {
      data: { $gte: Date; $lte: Date };
      status?: (typeof STATUS_VALUES)[number];
    } = {
      data: { $gte: start, $lte: end },
    };

    if (statusFilter) {
      query.status = statusFilter;
    }

    const entregas = await EntregaModel.find(query)
      .select(
        "data nome descricao status contato localizacao entregadorDefinido numeroNotas foto",
      )
      .sort({ data: 1, nome: 1 })
      .lean();

    return NextResponse.json({
      ok: true,
      entregas: entregas.map((item) => ({
        ...item,
        _id: String(item._id),
      })),
    });
  } catch (error) {
    console.error("Erro ao listar entregas:", error);
    return NextResponse.json(
      { ok: false, message: "Erro ao buscar entregas." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const dataStr = typeof body.data === "string" ? body.data : "";
    const nome = typeof body.nome === "string" ? body.nome.trim() : "";
    const descricao =
      typeof body.descricao === "string" ? body.descricao.trim() : "";
    const status = STATUS_VALUES.includes(body.status)
      ? body.status
      : "Pendente";
    const contato =
      typeof body.contato === "string" ? body.contato.trim() : "";
    const entregadorDefinido =
      parseEntregadorDefinido(body.entregadorDefinido) ?? "Emanuel";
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

    const entrega = await EntregaModel.create({
      data: dayBounds(dataStr),
      nome,
      descricao,
      status,
      contato,
      entregadorDefinido,
      numeroNotas,
    });

    return NextResponse.json({
      ok: true,
      entrega: {
        ...entrega.toObject(),
        _id: String(entrega._id),
      },
    });
  } catch (error) {
    console.error("Erro ao criar entrega:", error);
    return NextResponse.json(
      { ok: false, message: "Erro ao salvar entrega." },
      { status: 500 },
    );
  }
}
