// StayMarkers.jsx — Stitch hotel pin marker with price tag
import { useEffect, useRef } from 'react';
import L from 'leaflet';
import useMapStore from '../store/mapStore';

export default function StayMarkers({ stays, onStayClick }) {
  const map = useMapStore((s) => s.map);
  const markersRef = useRef([]);

  useEffect(() => {
    if (!map || !map.getContainer || !map.getContainer()?.isConnected) return;

    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current = [];

    if (!stays || stays.length === 0) return;

    stays.forEach((stay) => {
      if (stay.lat == null || stay.lng == null) return;

      const price = stay.price_per_night_inr || stay.pricePerNight || 3500;
      const formattedPrice = `₹${Number(price).toLocaleString('en-IN')}`;

      const stayHtml = `
        <div style="
          display: flex;
          flex-direction: column;
          align-items: center;
          cursor: pointer;
          font-family: Inter, sans-serif;
        ">
          <div style="
            display: flex;
            align-items: center;
            gap: 4px;
            background: #ffffff;
            padding: 4px 10px;
            border-radius: 9999px;
            box-shadow: 0 4px 16px rgba(0,0,0,0.15);
            border: 1.5px solid #ae2f34;
            transition: transform 0.2s ease;
          ">
            <span style="font-size: 13px;">🏨</span>
            <span style="font-size: 11px; font-weight: 700; color: #191c1e;">
              ${formattedPrice}
            </span>
          </div>
          <div style="width: 2px; height: 6px; background: #ae2f34;"></div>
          <div style="width: 6px; height: 6px; border-radius: 50%; background: #ae2f34;"></div>
        </div>
      `;

      const stayIcon = L.divIcon({
        className: 'custom-stay-marker',
        html: stayHtml,
        iconAnchor: [35, 30],
      });

      const marker = L.marker([stay.lat, stay.lng], { icon: stayIcon }).addTo(map);

      marker.on('click', () => {
        if (onStayClick) {
          onStayClick(stay);
        }
      });

      markersRef.current.push(marker);
    });

    return () => {
      markersRef.current.forEach((marker) => marker.remove());
      markersRef.current = [];
    };
  }, [map, stays, onStayClick]);

  return null;
}