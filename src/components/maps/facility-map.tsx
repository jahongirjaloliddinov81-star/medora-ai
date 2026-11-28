"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useMemo } from "react";
import L from "leaflet";
import { MapContainer, Marker, TileLayer, Tooltip, useMap, Circle } from "react-leaflet";
import type { Facility } from "@/types/medicine";
import { publicEnv } from "@/config/env";

const COLORS: Record<string, string> = { hospital: "#FF5266", clinic: "#53D8E8", doctors: "#8A83FF", pharmacy: "#39C99B", dentist: "#FFBF69" };

function pin(color: string, active: boolean, emergency: boolean) {
  const size = active ? 22 : 16;
  return L.divIcon({
    className: "",
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<span style="display:block;width:${size}px;height:${size}px;border-radius:999px;background:${color};border:${emergency ? 3 : 2}px solid ${active ? "#fff" : "#080B12"};box-shadow:0 0 0 ${active ? 6 : 4}px ${color}33,0 4px 10px rgba(0,0,0,.5)"></span>`,
  });
}

const userIcon = L.divIcon({
  className: "",
  iconSize: [18, 18],
  iconAnchor: [9, 9],
  html: `<span style="display:block;width:18px;height:18px;border-radius:999px;background:#8A83FF;border:3px solid #fff;box-shadow:0 0 0 8px rgba(138,131,255,.25)"></span>`,
});

function Recenter({ center, zoom }: { center: [number, number]; zoom: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, zoom, { animate: true });
  }, [map, center, zoom]);
  return null;
}

function FocusOn({ facility }: { facility?: Facility }) {
  const map = useMap();
  useEffect(() => {
    if (facility) map.panTo([facility.lat, facility.lon], { animate: true });
  }, [map, facility]);
  return null;
}

export default function FacilityMap({ center, radius, facilities, selectedId, onSelect, userLocation }: {
  center: [number, number];
  radius: number;
  facilities: Facility[];
  selectedId?: string;
  onSelect: (id: string) => void;
  userLocation?: [number, number];
}) {
  const zoom = radius <= 1500 ? 15 : radius <= 3000 ? 14 : radius <= 6000 ? 13 : 12;
  const selected = useMemo(() => facilities.find((f) => f.id === selectedId), [facilities, selectedId]);
  return (
    <MapContainer center={center} zoom={zoom} className="medora-map h-full w-full" scrollWheelZoom attributionControl>
      <TileLayer url={publicEnv.mapTileUrl} attribution={publicEnv.mapAttribution} />
      <Recenter center={center} zoom={zoom} />
      <FocusOn facility={selected} />
      <Circle center={center} radius={radius} pathOptions={{ color: "#53D8E8", weight: 1, opacity: 0.4, fillOpacity: 0.03 }} />
      {userLocation && <Marker position={userLocation} icon={userIcon} />}
      {facilities.map((f) => (
        <Marker
          key={f.id}
          position={[f.lat, f.lon]}
          icon={pin(f.emergency ? "#FF5266" : (COLORS[f.category] ?? "#53D8E8"), f.id === selectedId, f.emergency)}
          eventHandlers={{ click: () => onSelect(f.id) }}
          keyboard
        >
          {f.name && <Tooltip direction="top" offset={[0, -8]}>{f.name}</Tooltip>}
        </Marker>
      ))}
    </MapContainer>
  );
}
