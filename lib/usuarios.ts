/** IDs fixos dos usuários do sistema EcoClean. */
export const USUARIO_IDS = {
  gerencia: "gerencia_identificador",
  adm: "adm_identificador",
  motorista: "motorista_identificador",
} as const;

export type UsuarioIDSistema = (typeof USUARIO_IDS)[keyof typeof USUARIO_IDS];

export const MOTORISTA_USUARIO_ID = USUARIO_IDS.motorista;
