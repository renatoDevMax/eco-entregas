import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { MOTORISTA_USUARIO_ID } from "@/lib/usuarios";
import { DispositivoModel } from "@/models/Dispositivo";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const usuarioID =
      searchParams.get("usuarioID")?.trim() || MOTORISTA_USUARIO_ID;

    await connectDB();

    const dispositivo = await DispositivoModel.findOne({ usuarioID })
      .select("usuarioID nomeUsuario ultimaConexao ultimaCoordenada")
      .lean();

    if (!dispositivo) {
      return NextResponse.json(
        {
          success: false,
          message: "Nenhum dispositivo ativo encontrado.",
          dispositivo: null,
        },
        { status: 404 },
      );
    }

    return NextResponse.json({
      success: true,
      dispositivo: {
        ...dispositivo,
        _id: String(dispositivo._id),
      },
    });
  } catch (error) {
    console.error("Erro ao buscar localização ativa:", error);
    return NextResponse.json(
      { success: false, message: "Erro ao buscar localização ativa." },
      { status: 500 },
    );
  }
}
