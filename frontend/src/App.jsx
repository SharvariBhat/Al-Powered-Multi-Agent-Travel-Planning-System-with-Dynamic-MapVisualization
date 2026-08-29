import { useState, useEffect } from 'react';

import MapContainer from './components/MapContainer';
import PlaceMarkers from './components/PlaceMarkers';
import Sidebar from './components/Sidebar';
import PlaceChips from './components/PlaceChips';
import PlacesList from './components/PlacesList';

import useMapStore from './store/mapStore';
import api from './services/api';

export default function App() {
  const [places, setPlaces] = useState([]);

  const bbox = useMapStore(
    (s) => s.bbox
  );

  // When destination changes, fetch places
  // for Leaflet map markers
  useEffect(() => {
    if (!bbox) {
      setPlaces([]);
      return;
    }

    const fetchPlaces = async () => {
      try {
        const data = await api.get(
          '/api/city/places',
          {
            params: {
              bbox: bbox.join(','),
            },
          }
        );

        setPlaces(data.results || []);
      } catch (err) {
        console.error(
          'Failed to fetch places:',
          err
        );

        setPlaces([]);
      }
    };

    fetchPlaces();
  }, [bbox]);

  return (
    <div className="relative w-full h-full">
      {/* OpenStreetMap + Leaflet */}
      <MapContainer />

      {/* POI markers */}
      <PlaceMarkers places={places} />

      {/* Left sidebar */}
      <Sidebar>
        <PlaceChips />
        <PlacesList />
      </Sidebar>
    </div>
  );
}