import { NextResponse } from "next/server";
import { del, put } from "@vercel/blob";
import { connectDB } from "@/lib/mongodb";
import {
  detectarTipoReal,
  listaTiposPermitidos,
  MAX_FOTO_BYTES,
  montarPathnameFoto,
} from "@/lib/foto";
import { EntregaModel } from "@/models/Entrega";

export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

type FotoArmazenada = {
  url: string;
  pathname: string;
  contentType: string;
  tamanho: number;
  enviadaEm: Date;
};

/** Remove o arquivo órfão do Blob sem derrubar a resposta principal. */
async function removerBlob(pathname: string) {
  try {
    await del(pathname);
  } catch (error) {
    console.error("Erro ao remover foto do Blob:", pathname, error);
  }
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

    if (!process.env.BLOB_READ_WRITE_TOKEN) {
      return NextResponse.json(
        {
          ok: false,
          message:
            "Armazenamento de imagens não configurado (BLOB_READ_WRITE_TOKEN ausente).",
        },
        { status: 503 },
      );
    }

    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      return NextResponse.json(
        { ok: false, message: "Envie a imagem como multipart/form-data." },
        { status: 400 },
      );
    }

    const arquivo = formData.get("foto");
    if (!(arquivo instanceof File) || arquivo.size === 0) {
      return NextResponse.json(
        { ok: false, message: "Campo 'foto' é obrigatório e não pode ser vazio." },
        { status: 400 },
      );
    }

    if (arquivo.size > MAX_FOTO_BYTES) {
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

    const buffer = new Uint8Array(await arquivo.arrayBuffer());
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

    const entrega = await EntregaModel.findById(id).select("foto").lean<{
      _id: unknown;
      foto?: FotoArmazenada;
    }>();

    if (!entrega) {
      return NextResponse.json(
        { ok: false, message: "Entrega não encontrada." },
        { status: 404 },
      );
    }

    const anterior = entrega.foto?.pathname;

    const blob = await put(montarPathnameFoto(id, contentType), Buffer.from(buffer), {
      access: "public",
      contentType,
      addRandomSuffix: false,
    });

    const foto: FotoArmazenada = {
      url: blob.url,
      pathname: blob.pathname,
      contentType,
      tamanho: arquivo.size,
      enviadaEm: new Date(),
    };

    const atualizada = await EntregaModel.findByIdAndUpdate(
      id,
      { $set: { foto } },
      { new: true },
    ).lean();

    if (!atualizada) {
      // A entrega sumiu entre a leitura e a gravação — não deixa lixo no Blob.
      await removerBlob(blob.pathname);
      return NextResponse.json(
        { ok: false, message: "Entrega não encontrada." },
        { status: 404 },
      );
    }

    // Troca de foto: só apaga a antiga depois que a nova foi persistida.
    if (anterior && anterior !== blob.pathname) {
      await removerBlob(anterior);
    }

    return NextResponse.json({
      ok: true,
      entrega: { ...atualizada, _id: String(atualizada._id) },
    });
  } catch (error) {
    console.error("Erro ao enviar foto da entrega:", error);
    return NextResponse.json(
      { ok: false, message: "Erro ao enviar foto da entrega." },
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

    const entrega = await EntregaModel.findById(id).select("foto").lean<{
      _id: unknown;
      foto?: FotoArmazenada;
    }>();

    if (!entrega) {
      return NextResponse.json(
        { ok: false, message: "Entrega não encontrada." },
        { status: 404 },
      );
    }

    if (!entrega.foto?.pathname) {
      return NextResponse.json({ ok: true, removida: false });
    }

    const atualizada = await EntregaModel.findByIdAndUpdate(
      id,
      { $unset: { foto: "" } },
      { new: true },
    ).lean();

    await removerBlob(entrega.foto.pathname);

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
