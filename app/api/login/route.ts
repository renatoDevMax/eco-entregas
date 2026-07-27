import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { UsuarioModel } from "@/models/Usuario";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const nome = typeof body.nome === "string" ? body.nome.trim() : "";
    const senha = typeof body.senha === "string" ? body.senha : "";

    if (!nome || !senha) {
      return NextResponse.json(
        { ok: false, message: "Informe nome e senha." },
        { status: 400 },
      );
    }

    await connectDB();

    const usuario = await UsuarioModel.findOne({ nome }).lean();

    if (!usuario || usuario.senha !== senha) {
      return NextResponse.json(
        { ok: false, message: "Nome ou senha inválidos." },
        { status: 401 },
      );
    }

    const response = NextResponse.json({
      ok: true,
      message: "Login bem-sucedido.",
      nome: usuario.nome,
      usuarioID: usuario.usuarioID,
    });

    response.cookies.set("eco_user", String(usuario.nome), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 12,
    });

    if (usuario.usuarioID) {
      response.cookies.set("eco_user_id", String(usuario.usuarioID), {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 12,
      });
    }

    return response;
  } catch (error) {
    console.error("Erro no login:", error);
    return NextResponse.json(
      { ok: false, message: "Erro ao conectar com o servidor." },
      { status: 500 },
    );
  }
}
