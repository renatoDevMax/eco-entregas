import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { dayBounds } from "@/lib/dates";
import { isValidPhone } from "@/lib/phone";
import { EntregaModel } from "@/models/Entrega";

export const runtime = "nodejs";

const STATUS_VALUES = ["Pendente", "Confirmado", "Cancelado"] as const;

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

    const entrega = await EntregaModel.findByIdAndDelete(id).lean();

    if (!entrega) {
      return NextResponse.json(
        { ok: false, message: "Entrega não encontrada." },
        { status: 404 },
      );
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
