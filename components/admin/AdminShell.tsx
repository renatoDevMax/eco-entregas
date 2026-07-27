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
    <main className="relative h-dvh w-full overflow-hidden bg-eco-navy-deep">
      <div className="absolute inset-0">
        <AdminMapLoader entregas={mapEntregas} />
      </div>
      <AdminSidebar onEntregasChange={handleEntregasChange} />
    </main>
  );
}
