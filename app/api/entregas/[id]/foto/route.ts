import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import {
  detectarTipoReal,
  listaTiposPermitidos,
  MAX_FOTO_BYTES,
} from "@/lib/foto";
import {
  configurarCloudinary,
  enviarFotoCloudinary,
  removerFotoCloudinary,
} from "@/lib/fotoStorage";
import { EntregaModel } from "@/models/Entrega";

export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

type EntregaFoto = { _id: unknown; foto?: string };

type CorpoLido =
  | { ok: true; bytes: Uint8Array }
  | { ok: false; status: number; message: string };

/**
 * Aceita a imagem de duas formas:
 * - corpo binário puro (usado pelo app, com Content-Type de imagem);
 * - multipart/form-data no campo "foto" (navegador e ferramentas como curl).
 */
async function lerImagem(request: Request): Promise<CorpoLido> {
  const contentType = request.headers.get("content-type") ?? "";

  if (contentType.includes("multipart/form-data")) {
    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      return {
        ok: false,
        status: 400,
        message: "Não foi possível ler o multipart/form-data enviado.",
      };
    }

    const arquivo = formData.get("foto");
    if (!(arquivo instanceof File) || arquivo.size === 0) {
      return {
        ok: false,
        status: 400,
        message: "Campo 'foto' é obrigatório e não pode ser vazio.",
      };
    }

    return { ok: true, bytes: new Uint8Array(await arquivo.arrayBuffer()) };
  }

  const bytes = new Uint8Array(await request.arrayBuffer());

  if (bytes.byteLength === 0) {
    return {
      ok: false,
      status: 400,
      message: "Corpo da requisição vazio: envie os bytes da imagem.",
    };
  }

  return { ok: true, bytes };
}

export async function POST(request: Request, { params }: Params) {
  try {
    const { id } = await params;
    if (!id) {
      return NextResponse.json(
        { ok: false, message: "ID inválido." },
        { status: 400 },
      );
    }

    if (!configurarCloudinary()) {
      return NextResponse.json(
        {
          ok: false,
          message:
            "Cloudinary não configurado (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY e CLOUDINARY_API_SECRET).",
        },
        { status: 503 },
      );
    }

    const corpo = await lerImagem(request);

    if (!corpo.ok) {
      return NextResponse.json(
        { ok: false, message: corpo.message },
        { status: corpo.status },
      );
    }

    const buffer = corpo.bytes;

    if (buffer.byteLength > MAX_FOTO_BYTES) {
      return NextResponse.json(
        {
          ok: false,
          message: `Imagem muito grande. Limite de ${Math.floor(
            MAX_FOTO_BYTES / (1024 * 1024),
          )} MB.`,
        },
        { status: 413 },
      );
    }

    const contentType = detectarTipoReal(buffer);

    if (!contentType) {
      return NextResponse.json(
        {
          ok: false,
          message: `Formato não suportado. Aceitos: ${listaTiposPermitidos()}.`,
        },
        { status: 415 },
      );
    }

    await connectDB();

    const entrega = await EntregaModel.findById(id)
      .select("foto")
      .lean<EntregaFoto>();

    if (!entrega) {
      return NextResponse.json(
        { ok: false, message: "Entrega não encontrada." },
        { status: 404 },
      );
    }

    const anterior = entrega.foto;

    const url = await enviarFotoCloudinary({
      entregaId: id,
      bytes: buffer,
      contentType,
    });

    const atualizada = await EntregaModel.findByIdAndUpdate(
      id,
      { $set: { foto: url } },
      { new: true },
    ).lean();

    if (!atualizada) {
      // A entrega sumiu entre a leitura e a gravação — não deixa lixo no Cloudinary.
      await removerFotoCloudinary(url);
      return NextResponse.json(
        { ok: false, message: "Entrega não encontrada." },
        { status: 404 },
      );
    }

    // Troca de foto: só apaga a antiga depois que a nova foi persistida.
    if (anterior && anterior !== url) {
      await removerFotoCloudinary(anterior);
    }

    return NextResponse.json({
      ok: true,
      entrega: { ...atualizada, _id: String(atualizada._id) },
    });
  } catch (error) {
    console.error("Erro ao enviar foto da entrega:", error);

    // Erros do Cloudinary (credenciais, cota) trazem mensagem útil — não esconder.
    const detalhe =
      error && typeof error === "object" && "message" in error
        ? String((error as { message: unknown }).message)
        : null;

    return NextResponse.json(
      {
        ok: false,
        message: detalhe
          ? `Erro ao enviar foto da entrega: ${detalhe}`
          : "Erro ao enviar foto da entrega.",
      },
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

    const entrega = await EntregaModel.findById(id)
      .select("foto")
      .lean<EntregaFoto>();

    if (!entrega) {
      return NextResponse.json(
        { ok: false, message: "Entrega não encontrada." },
        { status: 404 },
      );
    }

    if (!entrega.foto) {
      return NextResponse.json({ ok: true, removida: false });
    }

    const atualizada = await EntregaModel.findByIdAndUpdate(
      id,
      { $unset: { foto: "" } },
      { new: true },
    ).lean();

    await removerFotoCloudinary(entrega.foto);

    return NextResponse.json({
      ok: true,
      removida: true,
      entrega: atualizada
        ? { ...atualizada, _id: String(atualizada._id) }
        : undefined,
    });
  } catch (error) {
    console.error("Erro ao remover foto da entrega:", error);
    return NextResponse.json(
      { ok: false, message: "Erro ao remover foto da entrega." },
      { status: 500 },
    );
  }
}
