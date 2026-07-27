"use client";

import dynamic from "next/dynamic";
import type { EntregaListItemData } from "@/components/entregas/EntregaListItem";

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
};

export default function AdminMapLoader({ entregas }: AdminMapLoaderProps) {
  return <AdminMap entregas={entregas} />;
}
