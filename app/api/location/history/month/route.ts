import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { MOTORISTA_USUARIO_ID } from "@/lib/usuarios";
import { HistoricoCoordenadaModel } from "@/models/HistoricoCoordenada";

export const runtime = "nodejs";

function diasNoMes(ano: number, mes: number) {
  return new Date(ano, mes, 0).getDate();
}

function pad2(value: number) {
  return String(value).padStart(2, "0");
}

/**
 * GET /api/location/history/month?ano=2026&mes=7&usuarioID=...
 * Retorna o histórico do motorista agrupado por dia do mês.
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const usuarioID =
      searchParams.get("usuarioID")?.trim() || MOTORISTA_USUARIO_ID;

    const now = new Date();
    const ano = Number(searchParams.get("ano") ?? now.getFullYear());
    const mes = Number(searchParams.get("mes") ?? now.getMonth() + 1);

    if (!Number.isInteger(ano) || ano < 2000 || ano > 2100) {
      return NextResponse.json(
        { success: false, message: "Ano inválido." },
        { status: 400 },
      );
    }

    if (!Number.isInteger(mes) || mes < 1 || mes > 12) {
      return NextResponse.json(
        { success: false, message: "Mês inválido. Use 1 a 12." },
        { status: 400 },
      );
    }

    const totalDias = diasNoMes(ano, mes);
    const from = `${ano}-${pad2(mes)}-01`;
    const to = `${ano}-${pad2(mes)}-${pad2(totalDias)}`;

    await connectDB();

    const historico = await HistoricoCoordenadaModel.find({
      usuarioID,
      data: { $gte: from, $lte: to },
    })
      .select("usuarioID nomeUsuario data timestamp coordenada")
      .sort({ timestamp: 1 })
      .lean();

    const porDia = new Map<string, typeof historico>();

    for (let day = 1; day <= totalDias; day += 1) {
      porDia.set(`${ano}-${pad2(mes)}-${pad2(day)}`, []);
    }

    for (const item of historico) {
      const lista = porDia.get(item.data);
      if (lista) lista.push(item);
    }

    const dias = [...porDia.entries()].map(([data, pontos]) => ({
      data,
      total: pontos.length,
      pontos: pontos.map((ponto) => ({
        ...ponto,
        _id: String(ponto._id),
      })),
    }));

    return NextResponse.json({
      success: true,
      usuarioID,
      ano,
      mes,
      dias,
    });
  } catch (error) {
    console.error("Erro ao buscar histórico mensal:", error);
    return NextResponse.json(
      { success: false, message: "Erro ao buscar histórico mensal." },
      { status: 500 },
    );
  }
}
