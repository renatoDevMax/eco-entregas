"use client";

import { MapContainer, TileLayer, ZoomControl } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import EcoBaseMarker from "@/components/admin/EcoBaseMarker";
import EntregaMapMarkers from "@/components/admin/EntregaMapMarkers";
import MotoristaLiveMarker from "@/components/admin/MotoristaLiveMarker";
import type { EntregaListItemData } from "@/components/entregas/EntregaListItem";

const MATINHOS_CENTER: [number, number] = [
  -25.822898727302825,
  -48.5405245891057,
];

type AdminMapProps = {
  entregas?: EntregaListItemData[];
};

export default function AdminMap({ entregas = [] }: AdminMapProps) {
  return (
    <MapContainer
      center={MATINHOS_CENTER}
      zoom={16}
      style={{ height: "100%", width: "100%" }}
      scrollWheelZoom
      zoomControl={false}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <ZoomControl position="bottomright" />
      <EcoBaseMarker position={MATINHOS_CENTER} />
      <EntregaMapMarkers entregas={entregas} />
      <MotoristaLiveMarker />
    </MapContainer>
  );
}
