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

function isValidCoordinate(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const usuarioID =
      typeof body.usuarioID === "string" ? body.usuarioID.trim() : "";
    const nomeUsuario =
      typeof body.nomeUsuario === "string" ? body.nomeUsuario.trim() : "";
    const latitude = body?.coordenada?.latitude;
    const longitude = body?.coordenada?.longitude;
    const accuracy = body?.accuracy;

    if (!usuarioID || !isValidCoordinate(latitude) || !isValidCoordinate(longitude)) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Campos obrigatórios: usuarioID, coordenada.latitude e coordenada.longitude.",
        },
        { status: 400 },
      );
    }

    const timestamp = body.timestamp
      ? new Date(body.timestamp)
      : new Date();

    if (Number.isNaN(timestamp.getTime())) {
      return NextResponse.json(
        { success: false, message: "timestamp inválido." },
        { status: 400 },
      );
    }

    if (!isLocationAccurate(accuracy)) {
      return NextResponse.json({
        success: true,
        armazenado: false,
        historico: false,
        motivo:
          "Coordenada ignorada: precisão ausente ou margem de erro de 100 m ou mais.",
      });
    }

    const coordenada = { latitude, longitude, accuracy };
    const nome = nomeUsuario || usuarioID;

    await connectDB();

    // Posição ao vivo continua atualizando (painel /admin).
    await DispositivoModel.findOneAndUpdate(
      { usuarioID },
      {
        $set: {
          usuarioID,
          nomeUsuario: nome,
          ultimaConexao: timestamp,
          ultimaCoordenada: coordenada,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );

    // Histórico só no expediente (08:00–18:00 America/Sao_Paulo).
    if (!isHorarioComercialBrasil(timestamp)) {
      return NextResponse.json({
        success: true,
        historico: false,
        motivo: "Fora do horário comercial (08:00–18:00 America/Sao_Paulo).",
      });
    }

    await HistoricoCoordenadaModel.create({
      usuarioID,
      nomeUsuario: nome,
      data: dateToBrazilInputValue(timestamp),
      timestamp,
      coordenada,
    });

    return NextResponse.json({ success: true, historico: true });
  } catch (error) {
    console.error("Erro ao registrar localização:", error);
    return NextResponse.json(
      { success: false, message: "Erro ao registrar localização." },
      { status: 500 },
    );
  }
}
