"use client";

import { useMemo } from "react";
import { Marker, Popup } from "react-leaflet";
import L from "leaflet";
import { renderToStaticMarkup } from "react-dom/server";
import { TbTruckDelivery } from "react-icons/tb";
import type { EntregaListItemData } from "@/components/entregas/EntregaListItem";

/** Coordenada padrão para entregas sem `localizacao`. */
export const ENTREGA_FALLBACK_COORDS: [number, number] = [
  -25.823129422918893,
  -48.540698253955156,
];

const STATUS_COLORS = {
  Confirmado: "#76bc21",
  Pendente: "#3b82f6",
  Cancelado: "#ef4444",
  Andamento: "#eab308",
} as const;

function resolvePosition(entrega: EntregaListItemData): [number, number] {
  const lat = entrega.localizacao?.latitude;
  const lng = entrega.localizacao?.longitude;

  if (
    typeof lat === "number" &&
    Number.isFinite(lat) &&
    typeof lng === "number" &&
    Number.isFinite(lng)
  ) {
    return [lat, lng];
  }

  return ENTREGA_FALLBACK_COORDS;
}

function createTruckIcon(status: EntregaListItemData["status"]) {
  const color = STATUS_COLORS[status] ?? STATUS_COLORS.Pendente;
  const html = renderToStaticMarkup(
    <div className="eco-entrega-marker__pin" style={{ backgroundColor: color }}>
      <TbTruckDelivery size={22} color="#ffffff" />
    </div>,
  );

  return L.divIcon({
    className: "eco-entrega-marker",
    html,
    iconSize: [40, 40],
    iconAnchor: [20, 20],
    popupAnchor: [0, -18],
  });
}

type EntregaMapMarkersProps = {
  entregas: EntregaListItemData[];
};

export default function EntregaMapMarkers({ entregas }: EntregaMapMarkersProps) {
  const icons = useMemo(
    () => ({
      Pendente: createTruckIcon("Pendente"),
      Confirmado: createTruckIcon("Confirmado"),
      Cancelado: createTruckIcon("Cancelado"),
      Andamento: createTruckIcon("Andamento"),
    }),
    [],
  );

  return (
    <>
      {entregas.map((entrega) => {
        const position = resolvePosition(entrega);
        const hasLocation = Boolean(
          entrega.localizacao &&
            Number.isFinite(entrega.localizacao.latitude) &&
            Number.isFinite(entrega.localizacao.longitude),
        );

        return (
          <Marker
            key={entrega._id}
            position={position}
            icon={icons[entrega.status] ?? icons.Pendente}
            title={entrega.nome}
          >
            <Popup>
              <div className="min-w-[160px] space-y-1 text-sm text-eco-navy-deep">
                <p className="font-semibold">{entrega.nome}</p>
                <p>
                  Status: <strong>{entrega.status}</strong>
                </p>
                {entrega.descricao?.trim() ? (
                  <p className="text-xs opacity-80">{entrega.descricao}</p>
                ) : null}
                {!hasLocation ? (
                  <p className="text-xs italic opacity-70">
                    Sem localização — ponto padrão EcoClean
                  </p>
                ) : null}
              </div>
            </Popup>
          </Marker>
        );
      })}
    </>
  );
}
