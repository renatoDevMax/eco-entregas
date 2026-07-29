import { Schema, models, model, type InferSchemaType } from "mongoose";

const CoordenadaSchema = new Schema(
  {
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    accuracy: { type: Number, required: false },
  },
  { _id: false },
);

const DispositivoSchema = new Schema(
  {
    usuarioID: { type: String, required: true, unique: true, index: true },
    nomeUsuario: { type: String, required: true },
    ultimaConexao: { type: Date, required: true },
    ultimaCoordenada: { type: CoordenadaSchema, required: true },
  },
  {
    collection: "dispositivos",
    strict: true,
  },
);

export type DispositivoDocument = InferSchemaType<typeof DispositivoSchema> & {
  _id: string;
};

export const DispositivoModel =
  models.Dispositivo || model("Dispositivo", DispositivoSchema);
