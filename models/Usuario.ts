import { Schema, models, model, type InferSchemaType } from "mongoose";

const UsuarioSchema = new Schema(
  {
    nome: { type: String, required: true },
    senha: { type: String, required: true },
    usuarioID: { type: String, required: true },
  },
  {
    collection: "usuarios",
    strict: false,
  },
);

export type Usuario = InferSchemaType<typeof UsuarioSchema>;

export const UsuarioModel =
  models.Usuario || model("Usuario", UsuarioSchema);
