// MapContainer.jsx

import { useEffect, useRef } from 'react';
import L from 'leaflet';
import useMapStore from '../store/mapStore';
import 'leaflet/dist/leaflet.css';

export default function MapContainer() {
  const containerRef = useRef(null);
  const mapRef = useRef(null);

  const setMap = useMapStore((s) => s.setMap);

  useEffect(() => {
    if (mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [22.59, 78.96],
      zoom: 4.5,
      zoomControl: false,
    });

    L.tileLayer(
      'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
      {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
      }
    ).addTo(map);

    L.control
      .zoom({
        position: 'bottomright',
      })
      .addTo(map);

    mapRef.current = map;
    setMap(map);

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [setMap]);

  return (
    <div
      ref={containerRef}
      className="fixed top-0 left-[380px] right-0 bottom-0"
    />
  );
}