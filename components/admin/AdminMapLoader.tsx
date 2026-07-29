"use client";

import dynamic from "next/dynamic";
import type { EntregaListItemData } from "@/components/entregas/EntregaListItem";
import type { RotaPonto } from "@/components/rota-diaria/RotaDiariaPolyline";

const AdminMap = dynamic(() => import("@/components/admin/AdminMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-dvh w-full items-center justify-center bg-eco-navy-deep text-eco-mist">
      Carregando mapa...
    </div>
  ),
});

type AdminMapLoaderProps = {
  entregas: EntregaListItemData[];
  rotaPontos?: RotaPonto[];
  rotaFoco?: {
    latitude: number;
    longitude: number;
    token: number;
  } | null;
  hideMotorista?: boolean;
};

export default function AdminMapLoader({
  entregas,
  rotaPontos,
  rotaFoco,
  hideMotorista,
}: AdminMapLoaderProps) {
  return (
    <AdminMap
      entregas={entregas}
      rotaPontos={rotaPontos}
      rotaFoco={rotaFoco}
      hideMotorista={hideMotorista}
    />
  );
}
