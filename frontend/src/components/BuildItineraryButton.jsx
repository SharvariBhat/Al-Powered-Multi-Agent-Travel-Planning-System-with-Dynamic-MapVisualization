// BuildItineraryButton.jsx — Stitch "Next Step" card for generating Day-wise Itinerary
import { useState } from 'react';
import useTripStore from '../store/tripStore';
import api from '../services/api';

export default function BuildItineraryButton() {
  const selectedPlaces = useTripStore((s) => s.selectedPlaces);
  const nearbyPois = useTripStore((s) => s.nearbyPois) || [];
  const selectedStay = useTripStore((s) => s.selectedStay);
  const recommendedStays = useTripStore((s) => s.recommendedStays) || [];
  const route = useTripStore((s) => s.route);
  const itinerary = useTripStore((s) => s.itinerary);
  const setItinerary = useTripStore((s) => s.setItinerary);
  const numDays = useTripStore((s) => s.numDays) || 3;
  const setNumDays = useTripStore((s) => s.setNumDays);
  const [loading, setLoading] = useState(false);

  // Show as soon as route is planned (at least 2 places) and itinerary not yet built
  if (!route || selectedPlaces.length < 2 || (itinerary && itinerary.length > 0)) {
    return null;
  }

  const stayName = selectedStay?.name || (recommendedStays.length > 0 ? recommendedStays[0].name : 'Central Hotel');

  const handleBuild = async () => {
    setLoading(true);
    try {
      const places = selectedPlaces.map((p) => ({
        name: p.name,
        category: p.category || 'attraction',
      }));

      const pois = nearbyPois.slice(0, 6).map((p) => ({
        name: p.name,
        category: p.category || 'attraction',
      }));

      const res = await api.post('/api/trip/itinerary', {
        places,
        pois,
        num_days: numDays,
        stay_name: stayName,
      });

      const data = res.data || res;
      setItinerary(data);
    } catch (err) {
      console.error('Itinerary build failed:', err);
      alert(err.message || 'Could not build itinerary. Try again.');
    }
    setLoading(false);
  };

  return (
    <div className="mt-6 p-5 bg-surface-container-low rounded-xl border border-outline-variant/30 relative overflow-hidden group">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2 text-primary">
          <span className="material-symbols-outlined text-[18px]">view_timeline</span>
          <h4 className="font-epilogue text-headline-md text-primary font-bold">Plan Day-by-Day</h4>
        </div>
        <span className="font-inter text-label-sm text-on-surface-variant">
          Stay: <b className="text-secondary font-semibold truncate max-w-[110px] inline-block align-bottom">{stayName}</b>
        </span>
      </div>

      {/* Duration selector */}
      <div className="flex items-center gap-2 mb-4">
        <span className="font-inter text-label-sm text-on-surface-variant">Duration:</span>
        {[2, 3, 4, 5, 7].map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => setNumDays && setNumDays(d)}
            className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer transition-all ${
              numDays === d
                ? 'bg-primary text-on-primary shadow-sm'
                : 'bg-surface border border-outline-variant/40 text-on-surface-variant hover:text-primary'
            }`}
          >
            {d} Days
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={handleBuild}
        disabled={loading}
        className="w-full py-3 rounded-full font-inter text-label-md font-semibold
          bg-secondary text-on-secondary hover:bg-secondary-container hover:text-on-secondary-container
          shadow-md transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
      >
        {loading ? (
          <>
            <span className="material-symbols-outlined text-[18px] animate-spin">progress_activity</span>
            <span>Organizing your days with AI...</span>
          </>
        ) : (
          <>
            <span className="material-symbols-outlined text-[18px]">auto_awesome</span>
            <span>Generate Day-wise Itinerary</span>
          </>
        )}
      </button>
    </div>
  );
}
