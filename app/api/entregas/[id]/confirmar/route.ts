import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { EntregaModel } from "@/models/Entrega";

export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

function parseLocalizacao(body: unknown) {
  if (!body || typeof body !== "object") return null;

  const localizacao = (body as { localizacao?: unknown }).localizacao;
  if (!localizacao || typeof localizacao !== "object") return null;

  const latitude = (localizacao as { latitude?: unknown }).latitude;
  const longitude = (localizacao as { longitude?: unknown }).longitude;

  if (
    typeof latitude !== "number" ||
    !Number.isFinite(latitude) ||
    typeof longitude !== "number" ||
    !Number.isFinite(longitude)
  ) {
    return null;
  }

  return { latitude, longitude };
}

export async function PATCH(request: Request, { params }: Params) {
  try {
    const { id } = await params;

    if (!id) {
      return NextResponse.json(
        { ok: false, message: "ID inválido." },
        { status: 400 },
      );
    }

    let body: unknown = {};
    try {
      body = await request.json();
    } catch {
      body = {};
    }

    const localizacao = parseLocalizacao(body);

    await connectDB();

    const update: {
      status: "Confirmado";
      localizacao?: { latitude: number; longitude: number };
    } = {
      status: "Confirmado",
    };

    if (localizacao) {
      update.localizacao = localizacao;
    }

    const entrega = await EntregaModel.findByIdAndUpdate(id, update, {
      new: true,
    }).lean();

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
    console.error("Erro ao confirmar entrega:", error);
    return NextResponse.json(
      { ok: false, message: "Erro ao confirmar entrega." },
      { status: 500 },
    );
  }
}
