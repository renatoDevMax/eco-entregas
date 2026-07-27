"use client";

import { useEffect, useMemo } from "react";
import { Marker, useMap } from "react-leaflet";
import L from "leaflet";

const ECO_MARKER: [number, number] = [
  -25.822898727302825,
  -48.5405245891057,
];

type EcoMarkerProps = {
  position?: [number, number];
};

function RecenterOnMount({ position }: { position: [number, number] }) {
  const map = useMap();

  useEffect(() => {
    map.setView(position, map.getZoom(), { animate: false });
  }, [map, position]);

  return null;
}

export default function EcoBaseMarker({
  position = ECO_MARKER,
}: EcoMarkerProps) {
  const icon = useMemo(
    () =>
      L.icon({
        iconUrl: "/logo-marcador.JPG",
        iconRetinaUrl: "/logo-marcador.JPG",
        iconSize: [64, 40],
        iconAnchor: [32, 40],
        popupAnchor: [0, -36],
        className: "eco-base-marker",
      }),
    [],
  );

  return (
    <>
      <RecenterOnMount position={position} />
      <Marker position={position} icon={icon} title="EcoClean" />
    </>
  );
}
