// PlannerPage.jsx — Interactive Map Workspace with full-fidelity Stitch design (screen e9a570d285584b7487c0a504d57b1ef9 & ae8b78826cf74f8e8f399196ce863670)
import { useState, useEffect, useCallback } from 'react';
import MapContainer from '../components/MapContainer';
import PlaceMarkers from '../components/PlaceMarkers';
import RouteLine from '../components/RouteLine';
import StayMarkers from '../components/StayMarkers';
import StayDrawer from '../components/StayDrawer';
import POIMarkers from '../components/POIMarkers';
import POIDrawer from '../components/POIDrawer';
import Sidebar from '../components/Sidebar';
import PlaceChips from '../components/PlaceChips';
import RouteInfo from '../components/RouteInfo';
import FindStaysButton from '../components/FindStaysButton';
import ExplorePOIsButton from '../components/ExplorePOIsButton';
import BuildItineraryButton from '../components/BuildItineraryButton';
import ItineraryPanel from '../components/ItineraryPanel';
import TransportPanel from '../components/TransportPanel';
import RentalPanel from '../components/RentalPanel';
import BudgetPanel from '../components/BudgetPanel';
import PipelineBar from '../components/PipelineBar';
import PlacesList from '../components/PlacesList';
import useMapStore from '../store/mapStore';
import useTripStore from '../store/tripStore';
import api from '../services/api';

export default function PlannerPage() {
  const [places, setPlaces] = useState([]);
  const [drawerStay, setDrawerStay] = useState(null);
  const [drawerPOI, setDrawerPOI] = useState(null);
  const bbox = useMapStore((s) => s.bbox);
  const destination = useMapStore((s) => s.destination);
  const selectedPlaces = useTripStore((s) => s.selectedPlaces);
  const setRoute = useTripStore((s) => s.setRoute);
  const recommendedStays = useTripStore((s) => s.recommendedStays);
  const nearbyPois = useTripStore((s) => s.nearbyPois);
  const setSelectedStay = useTripStore((s) => s.setSelectedStay);

  // Fetch POIs when destination changes
  useEffect(() => {
    if (!bbox) {
      setPlaces([]);
      return;
    }
    api.get('/api/city/places', { params: { bbox: bbox.join(',') } })
      .then((data) => setPlaces(data.results || []))
      .catch(() => setPlaces([]));
  }, [bbox]);

  // Auto-calculate route when 2 or more places are selected
  useEffect(() => {
    if (selectedPlaces.length < 2) {
      setRoute(null);
      return;
    }

    const timer = setTimeout(() => {
      const placesPayload = selectedPlaces.map((p) => ({
        name: p.name,
        coordinates: p.coordinates,
      }));

      api.post('/api/trip/route', { places: placesPayload })
        .then((res) => {
          const data = res.data || res;
          setRoute(data);
        })
        .catch((err) => {
          console.warn('Auto route calculation error:', err);
        });
    }, 400);

    return () => clearTimeout(timer);
  }, [selectedPlaces, setRoute]);

  const handleStayClick = useCallback((stay) => {
    setDrawerPOI(null);
    setDrawerStay(stay);
  }, []);

  const handleSelectStay = useCallback((stay) => {
    setSelectedStay(stay);
    setDrawerStay(null);
  }, [setSelectedStay]);

  const handlePOIClick = useCallback((poi) => {
    setDrawerStay(null);
    setDrawerPOI(poi);
  }, []);

  return (
    <div className="relative w-full h-[calc(100vh-80px)] mt-20 overflow-hidden bg-surface-container-lowest">
      {/* Map Container */}
      <MapContainer />

      {/* Map Overlays */}
      <PlaceMarkers places={places} />
      <RouteLine />
      <StayMarkers stays={recommendedStays} onStayClick={handleStayClick} />
      <POIMarkers pois={nearbyPois} onPOIClick={handlePOIClick} />

      {/* Floating Route Info Pill (centered) */}
      <RouteInfo />

      {/* Pipeline Trigger & Real-time status */}
      <PipelineBar />

      {/* Left Sidebar */}
      <Sidebar>
        {/* Selected places chips */}
        <PlaceChips />

        {/* Next Step: Find Stays Card (Prominently right below selected places) */}
        <FindStaysButton />

        {/* Next Step: Explore Nearby POIs */}
        <ExplorePOIsButton />

        {/* Next Step: Build Day-by-Day Itinerary */}
        <BuildItineraryButton />

        {/* Results Panels */}
        <ItineraryPanel />
        <TransportPanel />
        <RentalPanel />
        <BudgetPanel />

        {/* Full City Highlights Catalog */}
        <PlacesList />
      </Sidebar>

      {/* Right Stay Drawer */}
      {drawerStay && (
        <StayDrawer
          stay={drawerStay}
          onClose={() => setDrawerStay(null)}
          onSelect={handleSelectStay}
        />
      )}

      {/* Right POI Drawer */}
      {drawerPOI && (
        <POIDrawer
          poi={drawerPOI}
          onClose={() => setDrawerPOI(null)}
        />
      )}
    </div>
  );
}
