import { Schema, models, model, type InferSchemaType } from "mongoose";

const CoordenadaSchema = new Schema(
  {
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    accuracy: { type: Number, required: false },
  },
  { _id: false },
);

const HistoricoCoordenadaSchema = new Schema(
  {
    usuarioID: { type: String, required: true, index: true },
    nomeUsuario: { type: String, required: true },
    data: { type: String, required: true, index: true },
    timestamp: { type: Date, required: true },
    coordenada: { type: CoordenadaSchema, required: true },
  },
  {
    collection: "historico_coordenadas",
    strict: true,
  },
);

HistoricoCoordenadaSchema.index({ usuarioID: 1, data: 1, timestamp: 1 });

export type HistoricoCoordenadaDocument = InferSchemaType<
  typeof HistoricoCoordenadaSchema
> & {
  _id: string;
};

export const HistoricoCoordenadaModel =
  models.HistoricoCoordenada ||
  model("HistoricoCoordenada", HistoricoCoordenadaSchema);
