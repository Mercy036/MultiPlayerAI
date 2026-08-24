"use client";

import { useEffect } from "react";
import { MapContainer, TileLayer, Marker, Popup, CircleMarker } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";

// Fix for default marker icons in Next.js
const icon = L.icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

export default function MapComponent() {
  // Center roughly on India (NCR region / UP)
  const position: [number, number] = [26.8467, 80.9462]; // Lucknow / NCR area

  return (
    <div className="w-full h-full rounded-lg overflow-hidden relative">
      <style jsx global>{`
        .leaflet-container {
          background: var(--bg-surface) !important;
          font-family: inherit;
        }
        /* Dark mode filter for map tiles */
        .leaflet-tile-pane {
          filter: invert(100%) hue-rotate(180deg) brightness(95%) contrast(90%);
        }
        .leaflet-popup-content-wrapper {
          background-color: var(--bg-surface-elevated);
          color: var(--text-primary);
          border: 1px solid var(--border-color);
        }
        .leaflet-popup-tip {
          background-color: var(--bg-surface-elevated);
          border: 1px solid var(--border-color);
        }
      `}</style>
      <MapContainer
        center={position}
        zoom={6}
        scrollWheelZoom={false}
        className="w-full h-full z-0"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        
        {/* Incident Marker */}
        <Marker position={[25.4358, 81.8463]} icon={icon}>
          <Popup>
            <strong className="text-red-500">Agra-Prayagraj Failure</strong><br />
            Traffic halted. ETA 45m.
          </Popup>
        </Marker>

        {/* Train Markers */}
        <CircleMarker center={[26.4499, 80.3319]} radius={6} pathOptions={{ color: '#0070f3', fillColor: '#0070f3', fillOpacity: 1 }}>
          <Popup>EXP-101 (On Time)</Popup>
        </CircleMarker>
        <CircleMarker center={[27.1767, 78.0081]} radius={6} pathOptions={{ color: '#ee0000', fillColor: '#ee0000', fillOpacity: 1 }}>
          <Popup>FRT-44X (Halted)</Popup>
        </CircleMarker>
      </MapContainer>
    </div>
  );
}
