import { Schema, models, model, type InferSchemaType } from "mongoose";

const EntregaSchema = new Schema(
  {
    data: { type: Date, required: true },
    nome: { type: String, required: true },
    descricao: { type: String, default: "" },
    status: {
      type: String,
      enum: ["Pendente", "Confirmado", "Cancelado", "Andamento"],
      default: "Pendente",
    },
    contato: { type: String, default: "" },
    localizacao: {
      latitude: Number,
      longitude: Number,
    },
    entregadorDefinido: { type: String, required: false },
    numeroNotas: { type: Number, required: false },
    /** URL da imagem no Cloudinary. Opcional: entregas sem foto são válidas. */
    foto: { type: String, required: false },
  },
  {
    collection: "entregas",
    strict: false,
  },
);

export type EntregaDocument = InferSchemaType<typeof EntregaSchema> & {
  _id: string;
};

export const EntregaModel =
  models.Entrega || model("Entrega", EntregaSchema);
