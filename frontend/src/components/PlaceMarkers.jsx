// PlaceMarkers.jsx — Bubble style map markers matching Stitch design
import { useEffect, useRef } from 'react';
import L from 'leaflet';
import useMapStore from '../store/mapStore';
import useTripStore from '../store/tripStore';

export default function PlaceMarkers() {
  const map = useMapStore((s) => s.map);
  const selectedPlaces = useTripStore((s) => s.selectedPlaces);
  const markersRef = useRef([]);

  useEffect(() => {
    if (!map || !map.getContainer || !map.getContainer()?.isConnected) return;

    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current = [];

    selectedPlaces.forEach((place, index) => {
      const [lng, lat] = place.coordinates;
      if (lat == null || lng == null) return;

      const markerHtml = `
        <div style="
          display: flex;
          align-items: center;
          background: #ffffff;
          padding: 4px 10px;
          border-radius: 9999px;
          box-shadow: 0 4px 16px rgba(0,0,0,0.12);
          border: 2px solid #091426;
          cursor: pointer;
          transition: transform 0.2s ease;
          white-space: nowrap;
          font-family: Inter, sans-serif;
        ">
          <div style="
            width: 18px;
            height: 18px;
            background: #091426;
            color: #ffffff;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 10px;
            font-weight: 700;
            margin-right: 6px;
          ">
            ${index + 1}
          </div>
          <span style="font-size: 12px; font-weight: 600; color: #091426;">
            ${place.name}
          </span>
        </div>
      `;

      const customIcon = L.divIcon({
        className: 'custom-place-marker',
        html: markerHtml,
        iconAnchor: [30, 15],
      });

      const marker = L.marker([lat, lng], { icon: customIcon }).addTo(map);
      markersRef.current.push(marker);
    });

    return () => {
      markersRef.current.forEach((marker) => marker.remove());
      markersRef.current = [];
    };
  }, [map, selectedPlaces]);

  return null;
}