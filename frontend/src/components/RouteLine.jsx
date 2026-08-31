// RouteLine.jsx — Stitch dashed coral route polyline
import { useEffect, useRef } from 'react';
import L from 'leaflet';
import useMapStore from '../store/mapStore';
import useTripStore from '../store/tripStore';

export default function RouteLine() {
  const map = useMapStore((s) => s.map);
  const route = useTripStore((s) => s.route);
  const routeRef = useRef(null);

  useEffect(() => {
    if (!map || !map.getContainer || !map.getContainer()?.isConnected) return;

    if (routeRef.current) {
      map.removeLayer(routeRef.current);
      routeRef.current = null;
    }

    if (!route?.geojson) return;

    const coordinates = route.geojson.coordinates;
    if (!coordinates || coordinates.length < 2) return;

    // Convert [lng, lat] → [lat, lng]
    const latLngs = coordinates.map(([lng, lat]) => [lat, lng]);

    const routeLine = L.polyline(latLngs, {
      color: '#ae2f34',
      weight: 5,
      opacity: 0.85,
      dashArray: '8 6',
      lineCap: 'round',
      lineJoin: 'round',
    }).addTo(map);

    routeRef.current = routeLine;

    map.fitBounds(routeLine.getBounds(), {
      padding: [60, 60],
    });

    return () => {
      if (routeRef.current) {
        map.removeLayer(routeRef.current);
        routeRef.current = null;
      }
    };
  }, [map, route]);

  return null;
}