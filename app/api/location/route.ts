import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { dateToInputValue } from "@/lib/dates";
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

    const coordenada = { latitude, longitude };
    const data = dateToInputValue(timestamp);
    const nome = nomeUsuario || usuarioID;

    await connectDB();

    await Promise.all([
      DispositivoModel.findOneAndUpdate(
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
      ),
      HistoricoCoordenadaModel.create({
        usuarioID,
        nomeUsuario: nome,
        data,
        timestamp,
        coordenada,
      }),
    ]);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Erro ao registrar localização:", error);
    return NextResponse.json(
      { success: false, message: "Erro ao registrar localização." },
      { status: 500 },
    );
  }
}
