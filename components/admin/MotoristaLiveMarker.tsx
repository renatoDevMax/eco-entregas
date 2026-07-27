"use client";

import { useMemo } from "react";
import { Marker, Popup } from "react-leaflet";
import L from "leaflet";
import { renderToStaticMarkup } from "react-dom/server";
import { BsFilePersonFill } from "react-icons/bs";
import useSWR from "swr";

type UltimaCoordenada = {
  latitude: number;
  longitude: number;
};

type DispositivoAtivo = {
  usuarioID: string;
  nomeUsuario: string;
  ultimaConexao: string;
  ultimaCoordenada: UltimaCoordenada;
};

type ActiveLocationResponse = {
  success: boolean;
  message?: string;
  dispositivo: DispositivoAtivo | null;
};

const PINK = "#ec4899";

const fetcher = async (url: string): Promise<ActiveLocationResponse> => {
  const response = await fetch(url);
  const data = (await response.json()) as ActiveLocationResponse;

  if (!response.ok || !data.success || !data.dispositivo) {
    throw new Error(data.message || "Dispositivo inativo");
  }

  return data;
};

function createMotoristaIcon() {
  const html = renderToStaticMarkup(
    <div className="eco-motorista-marker__pin" style={{ backgroundColor: PINK }}>
      <BsFilePersonFill size={22} color="#ffffff" />
    </div>,
  );

  return L.divIcon({
    className: "eco-motorista-marker",
    html,
    iconSize: [40, 40],
    iconAnchor: [20, 20],
    popupAnchor: [0, -18],
  });
}

function formatUltimaConexao(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export default function MotoristaLiveMarker() {
  const { data } = useSWR<ActiveLocationResponse>(
    "/api/location/active",
    fetcher,
    {
      refreshInterval: 30000,
      revalidateOnFocus: true,
      shouldRetryOnError: false,
    },
  );

  const icon = useMemo(() => createMotoristaIcon(), []);

  const dispositivo = data?.dispositivo;
  const lat = dispositivo?.ultimaCoordenada?.latitude;
  const lng = dispositivo?.ultimaCoordenada?.longitude;

  if (
    !dispositivo ||
    typeof lat !== "number" ||
    !Number.isFinite(lat) ||
    typeof lng !== "number" ||
    !Number.isFinite(lng)
  ) {
    return null;
  }

  return (
    <Marker position={[lat, lng]} icon={icon} title="Motorista">
      <Popup>
        <div className="min-w-[150px] space-y-1 text-sm text-eco-navy-deep">
          <p className="font-semibold">Motorista</p>
          <p className="text-xs opacity-80">
            Última conexão: {formatUltimaConexao(dispositivo.ultimaConexao)}
          </p>
        </div>
      </Popup>
    </Marker>
  );
}
