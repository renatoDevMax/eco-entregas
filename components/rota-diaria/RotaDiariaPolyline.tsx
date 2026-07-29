"use client";

import { useEffect, useMemo } from "react";
import L from "leaflet";
import { renderToStaticMarkup } from "react-dom/server";
import { CircleMarker, Marker, Polyline, Popup, useMap } from "react-leaflet";
import { FiFlag, FiPlay } from "react-icons/fi";
import { formatBrDate } from "@/lib/dates";

export type RotaPonto = {
  _id: string;
  timestamp: string;
  coordenada: { latitude: number; longitude: number };
  usuarioID?: string;
  nomeUsuario?: string;
  data?: string;
};

const ROTA_COLOR = "#76bc21";

function createPinIcon(tipo: "inicio" | "fim") {
  const color = tipo === "inicio" ? ROTA_COLOR : "#ef4444";
  const html = renderToStaticMarkup(
    <div className="eco-rota-marker__pin" style={{ backgroundColor: color }}>
      {tipo === "inicio" ? (
        <FiPlay size={16} color="#ffffff" />
      ) : (
        <FiFlag size={16} color="#ffffff" />
      )}
    </div>,
  );

  return L.divIcon({
    className: "eco-rota-marker",
    html,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -14],
  });
}

function formatHora(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function formatDataHora(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

type RotaDiariaPolylineProps = {
  pontos: RotaPonto[];
  foco?: {
    latitude: number;
    longitude: number;
    token: number;
  } | null;
};

/** Traça a linha da rota do dia selecionado, do primeiro ao último ponto. */
export default function RotaDiariaPolyline({
  pontos,
  foco,
}: RotaDiariaPolylineProps) {
  const map = useMap();

  const posicoes = useMemo<[number, number][]>(
    () =>
      pontos
        .filter(
          (ponto) =>
            Number.isFinite(ponto.coordenada?.latitude) &&
            Number.isFinite(ponto.coordenada?.longitude),
        )
        .map((ponto) => [ponto.coordenada.latitude, ponto.coordenada.longitude]),
    [pontos],
  );

  const icons = useMemo(
    () => ({ inicio: createPinIcon("inicio"), fim: createPinIcon("fim") }),
    [],
  );

  useEffect(() => {
    if (posicoes.length === 0) return;

    if (posicoes.length === 1) {
      map.setView(posicoes[0], 18);
      return;
    }

    map.fitBounds(L.latLngBounds(posicoes), { padding: [48, 48] });
  }, [map, posicoes]);

  useEffect(() => {
    if (
      !foco ||
      !Number.isFinite(foco.latitude) ||
      !Number.isFinite(foco.longitude)
    ) {
      return;
    }

    map.flyTo([foco.latitude, foco.longitude], 19, {
      animate: true,
      duration: 1.2,
      easeLinearity: 0.2,
    });
  }, [foco, map]);

  if (posicoes.length === 0) return null;

  const primeiro = pontos[0];
  const ultimo = pontos[pontos.length - 1];

  return (
    <>
      <Polyline
        positions={posicoes}
        pathOptions={{
          color: ROTA_COLOR,
          weight: 4,
          opacity: 0.55,
          lineJoin: "round",
          lineCap: "round",
        }}
      />

      {pontos.map((ponto, index) => {
        const lat = ponto.coordenada?.latitude;
        const lng = ponto.coordenada?.longitude;
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

        return (
          <CircleMarker
            key={ponto._id}
            center={[lat, lng]}
            radius={6}
            pathOptions={{
              color: "#ffffff",
              weight: 1.5,
              opacity: 0.5,
              fillColor: ROTA_COLOR,
              fillOpacity: 0.45,
            }}
          >
            <Popup>
              <div className="min-w-[180px] space-y-1 text-sm text-eco-navy-deep">
                <p className="font-semibold">Ponto #{index + 1}</p>
                <p className="text-xs">{formatDataHora(ponto.timestamp)}</p>
                <p className="font-mono text-xs break-all opacity-80">
                  {lat.toFixed(6)}, {lng.toFixed(6)}
                </p>
                {ponto.nomeUsuario ? (
                  <p className="text-xs opacity-80">
                    Motorista: <strong>{ponto.nomeUsuario}</strong>
                  </p>
                ) : null}
                {ponto.data ? (
                  <p className="text-xs opacity-70">
                    Dia da rota: {formatBrDate(ponto.data)}
                  </p>
                ) : null}
              </div>
            </Popup>
          </CircleMarker>
        );
      })}

      <Marker position={posicoes[0]} icon={icons.inicio}>
        <Popup>
          <div className="space-y-1 text-sm text-eco-navy-deep">
            <p className="font-semibold">Início da rota</p>
            <p>{formatHora(primeiro.timestamp)}</p>
          </div>
        </Popup>
      </Marker>

      {posicoes.length > 1 ? (
        <Marker position={posicoes[posicoes.length - 1]} icon={icons.fim}>
          <Popup>
            <div className="space-y-1 text-sm text-eco-navy-deep">
              <p className="font-semibold">Fim da rota</p>
              <p>{formatHora(ultimo.timestamp)}</p>
              <p className="text-xs opacity-80">{pontos.length} pontos</p>
            </div>
          </Popup>
        </Marker>
      ) : null}
    </>
  );
}
