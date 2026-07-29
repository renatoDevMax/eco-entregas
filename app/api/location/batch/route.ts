import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import {
  dateToBrazilInputValue,
  isHorarioComercialBrasil,
} from "@/lib/horarioComercial";
import { isLocationAccurate } from "@/lib/locationAccuracy";
import { DispositivoModel } from "@/models/Dispositivo";
import { HistoricoCoordenadaModel } from "@/models/HistoricoCoordenada";

export const runtime = "nodejs";

/** Teto de segurança por requisição — evita payloads gigantes do app. */
const MAX_PONTOS = 500;

type PontoNormalizado = {
  timestamp: Date;
  coordenada: { latitude: number; longitude: number; accuracy: number };
};

function isValidCoordinate(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function normalizarPonto(raw: unknown): PontoNormalizado | null {
  if (!raw || typeof raw !== "object") return null;

  const ponto = raw as {
    timestamp?: unknown;
    accuracy?: unknown;
    coordenada?: { latitude?: unknown; longitude?: unknown };
  };

  const latitude = ponto.coordenada?.latitude;
  const longitude = ponto.coordenada?.longitude;
  const accuracy = ponto.accuracy;

  if (
    !isValidCoordinate(latitude) ||
    !isValidCoordinate(longitude) ||
    !isLocationAccurate(accuracy)
  ) {
    return null;
  }

  const timestamp =
    typeof ponto.timestamp === "string" || typeof ponto.timestamp === "number"
      ? new Date(ponto.timestamp)
      : new Date();

  if (Number.isNaN(timestamp.getTime())) return null;

  return { timestamp, coordenada: { latitude, longitude, accuracy } };
}

/**
 * Recebe o lote de coordenadas acumuladas no app enquanto ele esteve offline.
 * Só grava no histórico pontos entre 08:00 e 18:00 (America/Sao_Paulo).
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
      return NextResponse.json({
        success: true,
        inseridos: 0,
        ignorados: rawPontos.length,
      });
    }

    await connectDB();

    const maisRecente = pontos[pontos.length - 1];

    // Atualiza posição ao vivo com o ponto mais recente do lote (mesmo fora do expediente).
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
      if ((error as { code?: number }).code !== 11000) throw error;
    });

    const pontosComerciais = pontos.filter((ponto) =>
      isHorarioComercialBrasil(ponto.timestamp),
    );

    if (pontosComerciais.length > 0) {
      await HistoricoCoordenadaModel.insertMany(
        pontosComerciais.map((ponto) => ({
          usuarioID,
          nomeUsuario: nome,
          data: dateToBrazilInputValue(ponto.timestamp),
          timestamp: ponto.timestamp,
          coordenada: ponto.coordenada,
        })),
        { ordered: false },
      );
    }

    return NextResponse.json({
      success: true,
      inseridos: pontosComerciais.length,
      ignorados:
        rawPontos.length -
        pontos.length +
        (pontos.length - pontosComerciais.length),
      foraDoExpediente: pontos.length - pontosComerciais.length,
    });
  } catch (error) {
    console.error("Erro ao registrar lote de localizações:", error);
    return NextResponse.json(
      { success: false, message: "Erro ao registrar lote de localizações." },
      { status: 500 },
    );
  }
}
