import { Schema, models, model, type InferSchemaType } from "mongoose";

/** Só a referência do arquivo — o binário fica no Vercel Blob. */
const FotoSchema = new Schema(
  {
    url: { type: String, required: true },
    pathname: { type: String, required: true },
    contentType: { type: String, required: true },
    tamanho: { type: Number, required: true },
    enviadaEm: { type: Date, required: true },
  },
  { _id: false },
);

const EntregaSchema = new Schema(
  {
    data: { type: Date, required: true },
    nome: { type: String, required: true },
    descricao: { type: String, default: "" },
    status: {
      type: String,
      enum: ["Pendente", "Confirmado", "Cancelado"],
      default: "Pendente",
    },
    contato: { type: String, default: "" },
    localizacao: {
      latitude: Number,
      longitude: Number,
    },
    entregadorDefinido: { type: String, required: false },
    numeroNotas: { type: Number, required: false },
    foto: { type: FotoSchema, required: false, default: undefined },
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
