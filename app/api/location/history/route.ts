import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { todayInputValue } from "@/lib/dates";
import { MOTORISTA_USUARIO_ID } from "@/lib/usuarios";
import { HistoricoCoordenadaModel } from "@/models/HistoricoCoordenada";

export const runtime = "nodejs";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const usuarioID =
      searchParams.get("usuarioID")?.trim() || MOTORISTA_USUARIO_ID;
    const data = searchParams.get("data")?.trim() || todayInputValue();

    if (!DATE_RE.test(data)) {
      return NextResponse.json(
        {
          success: false,
          message: 'Parâmetro data inválido. Use o formato "YYYY-MM-DD".',
        },
        { status: 400 },
      );
    }

    await connectDB();

    const historico = await HistoricoCoordenadaModel.find({
      usuarioID,
      data,
    })
      .select("usuarioID nomeUsuario data timestamp coordenada")
      .sort({ timestamp: 1 })
      .lean();

    return NextResponse.json({
      success: true,
      usuarioID,
      data,
      pontos: historico.map((item) => ({
        ...item,
        _id: String(item._id),
      })),
    });
  } catch (error) {
    console.error("Erro ao buscar histórico de localização:", error);
    return NextResponse.json(
      { success: false, message: "Erro ao buscar histórico de localização." },
      { status: 500 },
    );
  }
}
