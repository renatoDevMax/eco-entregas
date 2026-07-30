/**
 * Regras de upload da foto da entrega.
 * O campo é opcional: entregas sem foto continuam válidas.
 */

/** Teto por arquivo. O app já deve comprimir antes de enviar. */
export const MAX_FOTO_BYTES = 5 * 1024 * 1024;

const TIPOS_PERMITIDOS = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
} as const;

export type FotoContentType = keyof typeof TIPOS_PERMITIDOS;

/** Assinaturas binárias — a extensão e o Content-Type enviados não são confiáveis. */
const ASSINATURAS: { tipo: FotoContentType; bytes: number[] }[] = [
  { tipo: "image/jpeg", bytes: [0xff, 0xd8, 0xff] },
  { tipo: "image/png", bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] },
];

export function isFotoContentType(value: unknown): value is FotoContentType {
  return typeof value === "string" && value in TIPOS_PERMITIDOS;
}

export function extensaoDoTipo(tipo: FotoContentType): string {
  return TIPOS_PERMITIDOS[tipo];
}

export function listaTiposPermitidos(): string {
  return Object.keys(TIPOS_PERMITIDOS).join(", ");
}

function comecaCom(buffer: Uint8Array, bytes: number[]): boolean {
  if (buffer.length < bytes.length) return false;
  return bytes.every((byte, index) => buffer[index] === byte);
}

/** WebP: "RIFF" nos bytes 0-3 e "WEBP" nos bytes 8-11. */
function isWebp(buffer: Uint8Array): boolean {
  if (buffer.length < 12) return false;
  const riff = [0x52, 0x49, 0x46, 0x46];
  const webp = [0x57, 0x45, 0x42, 0x50];
  return (
    comecaCom(buffer, riff) &&
    webp.every((byte, index) => buffer[8 + index] === byte)
  );
}

/**
 * Detecta o tipo real pelo conteúdo do arquivo.
 * Retorna null quando não é uma imagem aceita.
 */
export function detectarTipoReal(buffer: Uint8Array): FotoContentType | null {
  for (const { tipo, bytes } of ASSINATURAS) {
    if (comecaCom(buffer, bytes)) return tipo;
  }
  return isWebp(buffer) ? "image/webp" : null;
}

/** Caminho no Blob — nome aleatório, nunca o nome enviado pelo cliente. */
export function montarPathnameFoto(
  entregaId: string,
  tipo: FotoContentType,
): string {
  const sufixo = crypto.randomUUID();
  return `entregas/${entregaId}/${sufixo}.${extensaoDoTipo(tipo)}`;
}
