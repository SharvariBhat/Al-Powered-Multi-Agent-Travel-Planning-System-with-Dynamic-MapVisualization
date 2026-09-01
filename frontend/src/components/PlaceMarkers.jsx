// PlaceMarkers.jsx — Bubble style map markers matching Stitch design
import { useEffect, useRef } from 'react';
import L from 'leaflet';
import useMapStore from '../store/mapStore';
import useTripStore from '../store/tripStore';

const buildMapsUrl = (lat, lng) =>
  `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;

export default function PlaceMarkers() {
  const map = useMapStore((s) => s.map);
  const destination = useMapStore((s) => s.destination);
  const selectedPlaces = useTripStore((s) => s.selectedPlaces);
  const markersRef = useRef([]);

  useEffect(() => {
    if (!map || !map.getContainer || !map.getContainer()?.isConnected) return;

    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current = [];

    const placeItems = selectedPlaces.map((place, index) => {
      const [lng, lat] = place.coordinates;
      if (lat == null || lng == null) return null;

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

      const popupHtml = `
        <div style="font-family: Inter, sans-serif; min-width: 180px; padding: 4px 2px;">
          <div style="font-size: 12px; font-weight: 700; color: #091426; margin-bottom: 8px;">${place.name}</div>
          <a
            href="${buildMapsUrl(lat, lng)}"
            target="_blank"
            rel="noreferrer"
            style="
              display: inline-flex;
              align-items: center;
              justify-content: center;
              width: 100%;
              padding: 8px 10px;
              border-radius: 9999px;
              background: #ae2f34;
              color: #ffffff;
              text-decoration: none;
              font-size: 12px;
              font-weight: 700;
              letter-spacing: 0.02em;
            "
          >
            Navigate
          </a>
        </div>
      `;

      const marker = L.marker([lat, lng], { icon: customIcon }).bindPopup(popupHtml, {
        closeButton: true,
        autoPan: true,
      });

      marker.on('mouseover', () => marker.openPopup());
      marker.on('click', () => marker.openPopup());

      markersRef.current.push(marker);
      marker.addTo(map);
      return marker;
    });

    if (destination && destination.center) {
      const [lng, lat] = destination.center;
      const destinationHtml = `
        <div style="
          display: flex;
          align-items: center;
          background: #ffffff;
          padding: 4px 10px;
          border-radius: 9999px;
          box-shadow: 0 4px 16px rgba(0,0,0,0.12);
          border: 2px solid #2a5bff;
          cursor: pointer;
          white-space: nowrap;
          font-family: Inter, sans-serif;
        ">
          <span style="font-size: 12px; font-weight: 700; color: #091426;">
            ${destination.place_name?.split(',')[0] || 'Destination'}
          </span>
        </div>
      `;

      const destinationIcon = L.divIcon({
        className: 'custom-destination-marker',
        html: destinationHtml,
        iconAnchor: [30, 15],
      });

      const popupHtml = `
        <div style="font-family: Inter, sans-serif; min-width: 180px; padding: 4px 2px;">
          <div style="font-size: 12px; font-weight: 700; color: #091426; margin-bottom: 8px;">
            ${destination.place_name?.split(',')[0] || 'Destination'}
          </div>
          <a
            href="${buildMapsUrl(lat, lng)}"
            target="_blank"
            rel="noreferrer"
            style="
              display: inline-flex;
              align-items: center;
              justify-content: center;
              width: 100%;
              padding: 8px 10px;
              border-radius: 9999px;
              background: #2a5bff;
              color: #ffffff;
              text-decoration: none;
              font-size: 12px;
              font-weight: 700;
            "
          >
            Navigate
          </a>
        </div>
      `;

      const destinationMarker = L.marker([lat, lng], { icon: destinationIcon }).bindPopup(popupHtml, {
        closeButton: true,
        autoPan: true,
      });

      destinationMarker.on('mouseover', () => destinationMarker.openPopup());
      destinationMarker.on('click', () => destinationMarker.openPopup());
      markersRef.current.push(destinationMarker);
      destinationMarker.addTo(map);
    }

    return () => {
      markersRef.current.forEach((marker) => marker.remove());
      markersRef.current = [];
    };
  }, [map, destination, selectedPlaces]);

  return null;
}