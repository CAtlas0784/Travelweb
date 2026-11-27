'use client';

/**
 * Interactive detail map: the place's marker at its real coordinates plus
 * verified nearby records. OSM basemap recolored to the chart's night via
 * CSS filter; attribution rendered by Leaflet.
 */

import * as React from 'react';
import Link from 'next/link';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export interface NearbyMapPlace {
  slug: string;
  nameTh: string;
  latitude: number | null;
  longitude: number | null;
  distanceKm: number;
}

interface PlaceMapProps {
  lat: number;
  lng: number;
  nameTh: string;
  nearby: NearbyMapPlace[];
}

function placeMarker(color: string): L.DivIcon {
  return L.divIcon({
    className: 'siamatlas-marker',
    html:
      `<span style="display:block;width:16px;height:16px;border-radius:50%;background:${color};` +
      `border:3px solid #0d1830;box-shadow:0 0 0 2px rgba(255,255,255,.35), 0 0 16px ${color}88"></span>`,
    iconSize: [16, 16],
    iconAnchor: [8, 8],
  });
}

export function PlaceMap({ lat, lng, nameTh, nearby }: PlaceMapProps) {
  const geoNearby = nearby.filter(
    (n) => n.latitude !== null && n.longitude !== null,
  );

  return (
    <MapContainer
      center={[lat, lng]}
      zoom={13}
      minZoom={5}
      scrollWheelZoom={false}
      className="map-night h-full w-full"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <Marker position={[lat, lng]} icon={placeMarker('#ffa033')}>
        <Popup>
          <strong style={{ color: '#f2f5fb' }}>{nameTh}</strong>
          <div style={{ fontSize: 12, color: '#a9bdd9' }}>สถานที่นี้ — พิกัดจากข้อมูลต้นทาง</div>
        </Popup>
      </Marker>
      {geoNearby.map((n) =>
        n.latitude !== null && n.longitude !== null ? (
          <Marker key={n.slug} position={[n.latitude, n.longitude]} icon={placeMarker('#7fd1e8')}>
            <Popup>
              <strong style={{ color: '#f2f5fb' }}>{n.nameTh}</strong>
              <div style={{ fontSize: 12, color: '#a9bdd9' }}>ห่างประมาณ {n.distanceKm} กม. (เส้นตรง)</div>
              <div style={{ marginTop: 6 }}>
                <Link href={`/places/${n.slug}`} style={{ color: '#ffb35c' }}>
                  เปิดหน้าสถานที่ →
                </Link>
              </div>
            </Popup>
          </Marker>
        ) : null,
      )}
    </MapContainer>
  );
}
