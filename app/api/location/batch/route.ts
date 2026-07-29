import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { dateToInputValue } from "@/lib/dates";
import { DispositivoModel } from "@/models/Dispositivo";
import { HistoricoCoordenadaModel } from "@/models/HistoricoCoordenada";

export const runtime = "nodejs";

/** Teto de segurança por requisição — evita payloads gigantes do app. */
const MAX_PONTOS = 500;

type PontoNormalizado = {
  timestamp: Date;
  coordenada: { latitude: number; longitude: number };
};

function isValidCoordinate(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function normalizarPonto(raw: unknown): PontoNormalizado | null {
  if (!raw || typeof raw !== "object") return null;

  const ponto = raw as {
    timestamp?: unknown;
    coordenada?: { latitude?: unknown; longitude?: unknown };
  };

  const latitude = ponto.coordenada?.latitude;
  const longitude = ponto.coordenada?.longitude;

  if (!isValidCoordinate(latitude) || !isValidCoordinate(longitude)) {
    return null;
  }

  const timestamp =
    typeof ponto.timestamp === "string" || typeof ponto.timestamp === "number"
      ? new Date(ponto.timestamp)
      : new Date();

  if (Number.isNaN(timestamp.getTime())) return null;

  return { timestamp, coordenada: { latitude, longitude } };
}

/**
 * Recebe o lote de coordenadas acumuladas no app enquanto ele esteve offline.
 * Grava tudo no histórico e atualiza `dispositivos` apenas se o ponto mais
 * recente do lote for posterior à última conexão registrada.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();

    const usuarioID =
      typeof body.usuarioID === "string" ? body.usuarioID.trim() : "";
    const nomeUsuario =
      typeof body.nomeUsuario === "string" ? body.nomeUsuario.trim() : "";
    const rawPontos: unknown[] | null = Array.isArray(body.pontos)
      ? (body.pontos as unknown[])
      : null;

    if (!usuarioID || !rawPontos) {
      return NextResponse.json(
        {
          success: false,
          message: "Campos obrigatórios: usuarioID e pontos (array).",
        },
        { status: 400 },
      );
    }

    if (rawPontos.length > MAX_PONTOS) {
      return NextResponse.json(
        {
          success: false,
          message: `Envie no máximo ${MAX_PONTOS} pontos por requisição.`,
        },
        { status: 413 },
      );
    }

    const nome = nomeUsuario || usuarioID;
    const pontos = rawPontos
      .map(normalizarPonto)
      .filter((ponto): ponto is PontoNormalizado => ponto !== null)
      .sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());

    if (pontos.length === 0) {
      // Nada válido: responde ok para o app poder limpar a fila local.
      return NextResponse.json({ success: true, inseridos: 0, ignorados: rawPontos.length });
    }

    await connectDB();

    await HistoricoCoordenadaModel.insertMany(
      pontos.map((ponto) => ({
        usuarioID,
        nomeUsuario: nome,
        data: dateToInputValue(ponto.timestamp),
        timestamp: ponto.timestamp,
        coordenada: ponto.coordenada,
      })),
      { ordered: false },
    );

    const maisRecente = pontos[pontos.length - 1];

    await DispositivoModel.findOneAndUpdate(
      {
        usuarioID,
        $or: [
          { ultimaConexao: { $lt: maisRecente.timestamp } },
          { ultimaConexao: { $exists: false } },
        ],
      },
      {
        $set: {
          usuarioID,
          nomeUsuario: nome,
          ultimaConexao: maisRecente.timestamp,
          ultimaCoordenada: maisRecente.coordenada,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    ).catch((error) => {
      // Corrida com o envio ao vivo pode gerar conflito de upsert no índice único.
      if ((error as { code?: number }).code !== 11000) throw error;
    });

    return NextResponse.json({
      success: true,
      inseridos: pontos.length,
      ignorados: rawPontos.length - pontos.length,
    });
  } catch (error) {
    console.error("Erro ao registrar lote de localizações:", error);
    return NextResponse.json(
      { success: false, message: "Erro ao registrar lote de localizações." },
      { status: 500 },
    );
  }
}
