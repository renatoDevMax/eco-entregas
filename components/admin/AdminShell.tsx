"use client";

import { useCallback, useState } from "react";
import AdminMapLoader from "@/components/admin/AdminMapLoader";
import AdminSidebar from "@/components/admin/AdminSidebar";
import type { EntregaListItemData } from "@/components/entregas/EntregaListItem";

export default function AdminShell() {
  const [mapEntregas, setMapEntregas] = useState<EntregaListItemData[]>([]);

  const handleEntregasChange = useCallback((entregas: EntregaListItemData[]) => {
    setMapEntregas(entregas);
  }, []);

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-eco-navy-deep touch-manipulation">
      <div className="absolute inset-0 z-0 [&_.leaflet-control-zoom]:mb-[max(5.5rem,env(safe-area-inset-bottom))] md:[&_.leaflet-control-zoom]:mb-4">
        <AdminMapLoader entregas={mapEntregas} />
      </div>
      <AdminSidebar onEntregasChange={handleEntregasChange} />
    </main>
  );
}
