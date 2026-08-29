// Draws markers only for selected POIs on the Leaflet map

import { useEffect, useRef } from 'react';
import L from 'leaflet';

import useMapStore from '../store/mapStore';
import useTripStore from '../store/tripStore';
import { CATEGORY_COLORS } from '../utils/constants';

export default function PlaceMarkers() {
  const map = useMapStore((s) => s.map);

  const selectedPlaces = useTripStore(
    (s) => s.selectedPlaces
  );

  const markersRef = useRef([]);

  useEffect(() => {
    if (!map) return;

    // Remove all existing markers first
    markersRef.current.forEach((marker) => {
      marker.remove();
    });

    markersRef.current = [];

    // Create markers ONLY for selected places
    selectedPlaces.forEach((place) => {
      const color =
        CATEGORY_COLORS[place.category] || '#6366f1';

      const [lng, lat] = place.coordinates;

      const size = 16;

      const dot = document.createElement('div');

      dot.style.width = `${size}px`;
      dot.style.height = `${size}px`;
      dot.style.background = color;
      dot.style.borderRadius = '50%';
      dot.style.border = '2px solid #ffffff';
      dot.style.cursor = 'pointer';
      dot.style.transition = 'transform 0.2s ease';
      dot.style.boxShadow = `0 0 12px ${color}80`;

      // Hover effect
      dot.onmouseenter = () => {
        dot.style.transform = 'scale(1.4)';
      };

      dot.onmouseleave = () => {
        dot.style.transform = 'scale(1)';
      };

      // Popup
      const popupContent = `
        <div style="font-family:Inter,sans-serif">
          <p style="
            font-weight:600;
            font-size:13px;
            margin:0 0 3px 0;
          ">
            ${place.name}
          </p>

          <p style="
            font-size:11px;
            opacity:0.7;
            text-transform:capitalize;
            margin:0;
          ">
            ${place.category}
          </p>
        </div>
      `;

      const marker = L.marker(
        [lat, lng],
        {
          icon: L.divIcon({
            className: '',
            html: dot,
            iconSize: [size, size],
            iconAnchor: [size / 2, size / 2],
          }),
        }
      );

      marker
        .addTo(map)
        .bindPopup(popupContent, {
          closeButton: false,
          offset: [0, -6],
        });

      markersRef.current.push(marker);
    });

    // Cleanup
    return () => {
      markersRef.current.forEach((marker) => {
        marker.remove();
      });

      markersRef.current = [];
    };
  }, [map, selectedPlaces]);

  return null;
}