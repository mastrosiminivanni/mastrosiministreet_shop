"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect } from "react";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import { MARKETS, mapsUrl } from "@/data/markets";

/** Etichetta con il giorno ("Lun"), come le righe del calendario accanto; quella scelta è oro pieno. */
const pin = (giorno: string, active: boolean) =>
  L.divIcon({
    className: "pin-furgone",
    iconSize: [54, 34],
    iconAnchor: [27, 41],
    html: `<div class="pin" data-scelto="${active}">${giorno}</div>`,
  });

function FlyTo({ slug }: { slug: string }) {
  const map = useMap();
  useEffect(() => {
    const m = MARKETS.find((x) => x.slug === slug);
    if (m) map.flyTo([m.lat, m.lng], 15, { duration: 0.8 });
  }, [slug, map]);
  return null;
}

/** Mappa OpenStreetMap con i 6 mercati; il selezionato viene centrato. */
export default function MarketMap({ selected, onSelect }: { selected: string; onSelect: (slug: string) => void }) {
  const bounds = L.latLngBounds(MARKETS.map((m) => [m.lat, m.lng] as [number, number]));
  return (
    <div className="mappa isolate h-[360px] w-full overflow-hidden rounded-tag sm:h-[520px]">
      <MapContainer bounds={bounds} boundsOptions={{ padding: [30, 30] }} scrollWheelZoom={false} className="h-full w-full">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FlyTo slug={selected} />
        {MARKETS.map((m) => (
          <Marker
            key={m.slug}
            position={[m.lat, m.lng]}
            icon={pin(m.dayName.slice(0, 3), m.slug === selected)}
            zIndexOffset={m.slug === selected ? 1000 : 0}
            eventHandlers={{ click: () => onSelect(m.slug) }}
            keyboard
            title={`${m.dayName}: ${m.town}`}
          >
            <Popup>
              <strong>{m.dayName}, {m.town}</strong>
              <br />
              {m.spot}
              <br />
              <a href={mapsUrl(m)} rel="noopener">Indicazioni</a>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
