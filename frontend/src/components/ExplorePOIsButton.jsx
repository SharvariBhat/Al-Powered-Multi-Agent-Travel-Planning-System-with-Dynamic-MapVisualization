// ExplorePOIsButton.jsx — Stitch "Next Step" card for exploring nearby POIs
import { useState } from 'react';
import useTripStore from '../store/tripStore';
import useMapStore from '../store/mapStore';
import api from '../services/api';

export default function ExplorePOIsButton() {
  const selectedStay = useTripStore((s) => s.selectedStay);
  const recommendedStays = useTripStore((s) => s.recommendedStays) || [];
  const selectedPlaces = useTripStore((s) => s.selectedPlaces);
  const nearbyPois = useTripStore((s) => s.nearbyPois) || [];
  const setNearbyPois = useTripStore((s) => s.setNearbyPois);
  const destination = useMapStore((s) => s.destination);
  const [loading, setLoading] = useState(false);

  const activeStay = selectedStay || (recommendedStays.length > 0 ? recommendedStays[0] : null);
  if (!activeStay || nearbyPois.length > 0) return null;

  const handleExplore = async () => {
    setLoading(true);
    try {
      const places = selectedPlaces.map((p) => ({
        name: p.name,
        coordinates: p.coordinates,
      }));
      const res = await api.post('/api/trip/pois', {
        stay: { name: activeStay.name, lat: activeStay.lat, lng: activeStay.lng },
        places,
        destination: destination?.place_name?.split(',')[0] || 'India',
      });
      const data = res.data || res;
      setNearbyPois(data);
    } catch (err) {
      console.error('POI exploration failed:', err);
      alert('Could not explore POIs. Try again.');
    }
    setLoading(false);
  };

  return (
    <div className="mt-6">
      {/* Active stay badge */}
      <div className="flex items-center gap-3 px-4 py-3 rounded-xl
        bg-tertiary-fixed/15 border border-tertiary-fixed-dim/20 mb-3">
        <span className="material-symbols-outlined text-on-tertiary-container text-[18px]"
          style={{ fontVariationSettings: "'FILL' 1" }}>hotel</span>
        <span className="font-inter text-[13px] font-medium text-on-surface flex-1 truncate">
          {selectedStay ? `Selected: ${selectedStay.name}` : `Stay: ${activeStay.name}`}
        </span>
      </div>

      {/* Explore card */}
      <div className="p-5 bg-primary-fixed/20 rounded-xl relative overflow-hidden group cursor-pointer
        transition-colors hover:bg-primary-fixed/30 border border-primary-fixed-dim/20">
        <div className="absolute -right-8 -top-8 w-32 h-32 bg-primary-fixed rounded-full blur-2xl opacity-40
          pointer-events-none group-hover:opacity-60 transition-opacity" />
        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-3 text-on-primary-container">
            <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>explore</span>
            <span className="font-inter text-label-md uppercase tracking-widest">Next Step</span>
          </div>
          <h4 className="font-epilogue text-headline-md text-on-surface mb-2">
            Explore nearby attractions
          </h4>
          <p className="font-inter text-body-md text-on-surface-variant mb-4">
            Discover local gems, restaurants, and activities near your stay.
          </p>
          <button
            onClick={handleExplore}
            disabled={loading}
            className="font-inter text-label-md text-on-primary bg-primary px-5 py-2.5 rounded-full
              hover:bg-inverse-surface transition-colors cursor-pointer
              disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[16px] animate-spin">progress_activity</span>
                Exploring nearby...
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[16px]">travel_explore</span>
                Explore Attractions
              </span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
