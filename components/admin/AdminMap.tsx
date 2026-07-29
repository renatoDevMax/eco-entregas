"use client";

import { MapContainer, TileLayer, ZoomControl } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import EcoBaseMarker from "@/components/admin/EcoBaseMarker";
import EntregaMapMarkers from "@/components/admin/EntregaMapMarkers";
import MotoristaLiveMarker from "@/components/admin/MotoristaLiveMarker";
import RotaDiariaPolyline, {
  type RotaPonto,
} from "@/components/rota-diaria/RotaDiariaPolyline";
import type { EntregaListItemData } from "@/components/entregas/EntregaListItem";

const MATINHOS_CENTER: [number, number] = [
  -25.822898727302825,
  -48.5405245891057,
];

type AdminMapProps = {
  entregas?: EntregaListItemData[];
  /** Pontos do dia selecionado em /rota-diaria (traça a linha da rota). */
  rotaPontos?: RotaPonto[];
  /** Coordenada solicitada pela lista para centralização suave. */
  rotaFoco?: {
    latitude: number;
    longitude: number;
    token: number;
  } | null;
  /** Oculta o marcador em tempo real (usado no histórico). */
  hideMotorista?: boolean;
};

export default function AdminMap({
  entregas = [],
  rotaPontos = [],
  rotaFoco = null,
  hideMotorista = false,
}: AdminMapProps) {
  return (
    <MapContainer
      center={MATINHOS_CENTER}
      zoom={17}
      maxZoom={21}
      style={{ height: "100%", width: "100%" }}
      scrollWheelZoom
      zoomControl={false}
    >
      {/* Satélite Google + labels (hybrid). lyrs=s = só satélite. */}
      <TileLayer
        attribution="Google"
        url="https://{s}.google.com/vt/lyrs=y&x={x}&y={y}&z={z}"
        subdomains={["mt0", "mt1", "mt2", "mt3"]}
        maxZoom={21}
      />
      <ZoomControl position="bottomright" />
      <EcoBaseMarker position={MATINHOS_CENTER} />
      <EntregaMapMarkers entregas={entregas} />
      {rotaPontos.length > 0 ? (
        <RotaDiariaPolyline pontos={rotaPontos} foco={rotaFoco} />
      ) : null}
      {hideMotorista ? null : <MotoristaLiveMarker />}
    </MapContainer>
  );
}
