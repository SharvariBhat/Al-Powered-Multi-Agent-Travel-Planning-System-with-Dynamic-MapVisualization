// POIMarkers.jsx — Stitch bubble style POI markers on map
import { useEffect, useRef } from 'react';
import L from 'leaflet';
import useMapStore from '../store/mapStore';

export default function POIMarkers({ pois, onPOIClick }) {
  const map = useMapStore((s) => s.map);
  const markersRef = useRef([]);

  useEffect(() => {
    if (!map || !map.getContainer || !map.getContainer()?.isConnected) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    if (!pois || pois.length === 0) return;

    pois.forEach((poi) => {
      if (poi.lat == null || poi.lng == null) return;

      const poiHtml = `
        <div style="
          display: flex;
          align-items: center;
          background: #ffffff;
          padding: 3px 8px;
          border-radius: 9999px;
          box-shadow: 0 3px 12px rgba(0,0,0,0.1);
          border: 1px solid #75777d;
          cursor: pointer;
          white-space: nowrap;
          font-family: Inter, sans-serif;
        ">
          <div style="
            width: 14px;
            height: 14px;
            background: #545f73;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            margin-right: 4px;
          "></div>
          <span style="font-size: 11px; font-weight: 600; color: #191c1e;">
            ${poi.name}
          </span>
        </div>
      `;

      const poiIcon = L.divIcon({
        className: 'custom-poi-marker',
        html: poiHtml,
        iconAnchor: [25, 12],
      });

      const marker = L.marker([poi.lat, poi.lng], { icon: poiIcon }).addTo(map);

      marker.on('click', () => {
        if (onPOIClick) {
          onPOIClick(poi);
        }
      });

      markersRef.current.push(marker);
    });

    return () => {
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
    };
  }, [map, pois, onPOIClick]);

  return null;
}
