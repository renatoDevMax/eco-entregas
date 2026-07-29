"use client";

import { useCallback, useState } from "react";
import AdminMapLoader from "@/components/admin/AdminMapLoader";
import type { HistoricoPonto } from "@/components/rota-diaria/RotaDiariaPanel";
import RotaDiariaSidebar from "@/components/rota-diaria/RotaDiariaSidebar";

export default function RotaDiariaShell() {
  const [rotaPontos, setRotaPontos] = useState<HistoricoPonto[]>([]);
  const [rotaFoco, setRotaFoco] = useState<{
    latitude: number;
    longitude: number;
    token: number;
  } | null>(null);

  const handleRotaChange = useCallback((pontos: HistoricoPonto[]) => {
    setRotaPontos((current) => {
      if (
        current.length === pontos.length &&
        current.every((ponto, index) => ponto._id === pontos[index]?._id)
      ) {
        return current;
      }
      return pontos;
    });
    setRotaFoco(null);
  }, []);

  const handlePontoClick = useCallback((ponto: HistoricoPonto) => {
    setRotaFoco({
      latitude: ponto.coordenada.latitude,
      longitude: ponto.coordenada.longitude,
      token: Date.now(),
    });
  }, []);

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-eco-navy-deep touch-manipulation">
      <div className="absolute inset-0 z-0 [&_.leaflet-control-zoom]:mb-[max(5.5rem,env(safe-area-inset-bottom))] md:[&_.leaflet-control-zoom]:mb-4">
        {/* Mapa igual ao /admin — aqui exibe a rota do dia selecionado. */}
        <AdminMapLoader
          entregas={[]}
          rotaPontos={rotaPontos}
          rotaFoco={rotaFoco}
          hideMotorista
        />
      </div>
      <RotaDiariaSidebar
        onRotaChange={handleRotaChange}
        onPontoClick={handlePontoClick}
      />
    </main>
  );
}
