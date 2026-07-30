import { v2 as cloudinary } from "cloudinary";
import type { FotoContentType } from "@/lib/foto";

/**
 * As imagens ficam no Cloudinary; no MongoDB a entrega guarda apenas a URL.
 * O public_id é derivado da própria URL quando precisamos apagar o arquivo.
 */
const PASTA_BASE = "eco-entregas/entregas";

let configurado = false;

/** Retorna false quando faltam credenciais no ambiente. */
export function configurarCloudinary(): boolean {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) return false;

  if (!configurado) {
    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret,
      secure: true,
    });
    configurado = true;
  }

  return true;
}

/** Envia os bytes e devolve a URL pública (https) da imagem. */
export async function enviarFotoCloudinary(params: {
  entregaId: string;
  bytes: Uint8Array;
  contentType: FotoContentType;
}): Promise<string> {
  const { entregaId, bytes } = params;

  if (!configurarCloudinary()) {
    throw new Error("Cloudinary não configurado.");
  }

  return new Promise<string>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: `${PASTA_BASE}/${entregaId}`,
        resource_type: "image",
        overwrite: false,
      },
      (error, result) => {
        if (error || !result?.secure_url) {
          reject(error ?? new Error("Cloudinary não retornou a URL da imagem."));
          return;
        }
        resolve(result.secure_url);
      },
    );

    stream.end(Buffer.from(bytes));
  });
}

/**
 * Extrai o public_id de uma URL do Cloudinary.
 * Formato: /image/upload/<transformações opcionais>/v<versão>/<public_id>.<ext>
 */
export function publicIdDaUrl(url: string): string | null {
  try {
    const { pathname } = new URL(url);
    const match = pathname.match(/\/upload\/(?:.*?\/)?v\d+\/(.+)$/);
    if (!match) return null;

    return decodeURIComponent(match[1]).replace(/\.[^./]+$/, "");
  } catch {
    return null;
  }
}

/** Remove a imagem do Cloudinary sem derrubar o fluxo da entrega. */
export async function removerFotoCloudinary(url: string) {
  if (!url || !configurarCloudinary()) return;

  const publicId = publicIdDaUrl(url);
  if (!publicId) {
    console.error("Não foi possível extrair o public_id da URL:", url);
    return;
  }

  try {
    await cloudinary.uploader.destroy(publicId, { resource_type: "image" });
  } catch (error) {
    console.error("Erro ao remover imagem do Cloudinary:", publicId, error);
  }
}
