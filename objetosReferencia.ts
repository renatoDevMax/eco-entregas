interface Login {
  nome: string;
  senha: string;
}

interface Usuario {
  nome: string;
  senha: string;
  usuarioID: string;
}

interface Coordenada {
  latitude: number;
  longitude: number;
}

interface Dispositivo {
  usuarioID: string;
  nomeUsuario: string;
  ultimaConexao: Date;
  ultimaCoordenada: Coordenada;
}

interface HistoricoCoordenada {
  usuarioID: string;
  nomeUsuario: string;
  data: string;
  timestamp: Date;
  coordenada: Coordenada;
}

interface LocationPayload {
  usuarioID: string;
  nomeUsuario: string;
  timestamp: string;
  coordenada: Coordenada;
}

interface Entregas {
  data: Date;
  nome: string;
  descricao: string;
  status: "Pendente" | "Confirmado" | "Cancelado" | "Andamento";
  contato: string;
  localizacao?: Coordenada;
  /** Opcional — entregas antigas podem não ter. */
  entregadorDefinido?: string;
  /** Opcional — entregas antigas podem não ter. */
  numeroNotas?: number;
  /** URL opcional da foto de comprovação no Cloudinary. */
  foto?: string;
}

export type {
  Login,
  Usuario,
  Coordenada,
  Dispositivo,
  HistoricoCoordenada,
  LocationPayload,
  Entregas,
};
