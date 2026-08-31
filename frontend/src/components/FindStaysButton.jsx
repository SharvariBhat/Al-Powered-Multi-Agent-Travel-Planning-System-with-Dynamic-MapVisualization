// FindStaysButton.jsx — Stitch "Next Step" card for finding accommodation along the route
import { useState } from 'react';
import useTripStore from '../store/tripStore';
import useMapStore from '../store/mapStore';
import api from '../services/api';

export default function FindStaysButton() {
  const selectedPlaces = useTripStore((s) => s.selectedPlaces);
  const budgetPref = useTripStore((s) => s.budgetPref) || 'moderate';
  const numDays = useTripStore((s) => s.numDays) || 3;
  const numPeople = useTripStore((s) => s.numPeople) || 2;
  const setRecommendedStays = useTripStore((s) => s.setRecommendedStays);
  const recommendedStays = useTripStore((s) => s.recommendedStays) || [];
  const selectedStay = useTripStore((s) => s.selectedStay);
  const setSelectedStay = useTripStore((s) => s.setSelectedStay);
  const setRoute = useTripStore((s) => s.setRoute);
  const [loading, setLoading] = useState(false);

  // Show as long as 2 or more places are selected
  if (selectedPlaces.length < 2) return null;

  const handleFindStays = async () => {
    setLoading(true);
    try {
      const places = selectedPlaces.map((p) => ({
        name: p.name,
        coordinates: p.coordinates,
      }));

      // Calculate route if not already done
      try {
        const routeRes = await api.post('/api/trip/route', { places });
        const routeData = routeRes.data || routeRes;
        setRoute(routeData);
      } catch (e) {
        console.warn('Route calculation warning:', e);
      }

      // Fetch recommended stays
      const response = await api.post('/api/trip/stays', {
        places,
        budget_pref: budgetPref,
        num_days: numDays,
        num_people: numPeople,
      });

      const raw = response;
      const stays = Array.isArray(raw?.data)
        ? raw.data
        : Array.isArray(raw?.stays)
        ? raw.stays
        : Array.isArray(raw)
        ? raw
        : [];

      console.log(`[FindStays] Loaded ${stays.length} stays from backend`);
      setRecommendedStays(stays);

      if (stays.length > 0 && !selectedStay) {
        setSelectedStay(stays[0]);
      }
    } catch (err) {
      console.error('Finding stays failed:', err);
      alert(err?.message || 'Could not find stays. Try again.');
    } finally {
      setLoading(false);
    }
  };

  // If stays already loaded, show a compact stay switcher card
  if (recommendedStays.length > 0) {
    return (
      <div className="my-4 p-4 rounded-2xl bg-tertiary-fixed/20 border border-tertiary-fixed-dim/30 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-tertiary-fixed text-on-tertiary-fixed flex items-center justify-center">
            <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>
              hotel
            </span>
          </div>
          <div>
            <span className="font-inter text-[11px] uppercase tracking-widest text-on-tertiary-container font-bold block">
              Stays Loaded ({recommendedStays.length})
            </span>
            <p className="font-inter text-xs font-bold text-primary truncate max-w-[180px]">
              {selectedStay ? selectedStay.name : `${recommendedStays.length} hotel pins on map`}
            </p>
          </div>
        </div>

        <button
          onClick={handleFindStays}
          disabled={loading}
          className="text-xs font-inter font-semibold text-secondary hover:underline cursor-pointer"
        >
          {loading ? 'Refreshing...' : 'Re-calculate'}
        </button>
      </div>
    );
  }

  return (
    <div className="my-4 p-5 bg-tertiary-fixed/25 rounded-2xl relative overflow-hidden group border border-tertiary-fixed-dim/40 shadow-sm transition-all hover:bg-tertiary-fixed/35">
      {/* Decorative ambient blur circle */}
      <div className="absolute -right-8 -top-8 w-32 h-32 bg-tertiary-fixed rounded-full blur-2xl opacity-50 pointer-events-none group-hover:opacity-70 transition-opacity" />

      <div className="relative z-10">
        <div className="flex items-center gap-2 mb-2 text-on-tertiary-container">
          <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>
            auto_awesome
          </span>
          <span className="font-inter text-label-sm uppercase tracking-widest font-bold">
            Next Step
          </span>
        </div>

        <h4 className="font-epilogue text-headline-md text-primary font-bold mb-1.5 leading-snug">
          Find a stay along your route
        </h4>
        <p className="font-inter text-body-md text-on-surface-variant mb-4 text-xs leading-relaxed">
          Our AI analyzes your {selectedPlaces.length} selected stops to find top-rated accommodations that minimize driving detours.
        </p>

        <button
          onClick={handleFindStays}
          disabled={loading}
          className="w-full font-inter text-label-sm uppercase tracking-wider font-semibold text-on-primary bg-primary py-3 px-6 rounded-full hover:bg-inverse-surface transition-all cursor-pointer shadow-md flex items-center justify-center gap-2 disabled:opacity-50"
        >
          {loading ? (
            <>
              <span className="material-symbols-outlined text-[18px] animate-spin">progress_activity</span>
              <span>Finding strategic stays...</span>
            </>
          ) : (
            <>
              <span className="material-symbols-outlined text-[18px]">hotel</span>
              <span>Find Stays & View Pins</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}