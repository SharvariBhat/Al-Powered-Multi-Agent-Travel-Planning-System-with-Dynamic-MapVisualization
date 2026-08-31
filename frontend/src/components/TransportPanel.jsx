// TransportPanel.jsx — Stitch light-editorial inter-city transport panel
import { useState, useEffect } from 'react';
import useTripStore from '../store/tripStore';
import useMapStore from '../store/mapStore';
import api from '../services/api';

const MODE_META = {
  flight: { icon: 'flight', color: 'text-sky-600', bg: 'bg-sky-50' },
  train: { icon: 'train', color: 'text-amber-700', bg: 'bg-amber-50' },
  bus: { icon: 'directions_bus', color: 'text-emerald-700', bg: 'bg-emerald-50' },
  car: { icon: 'directions_car', color: 'text-indigo-700', bg: 'bg-indigo-50' },
  cab: { icon: 'local_taxi', color: 'text-yellow-700', bg: 'bg-yellow-50' },
};

export default function TransportPanel() {
  const [loading, setLoading] = useState(false);
  const [transportData, setTransportData] = useState(null);
  const [customOrigin, setCustomOrigin] = useState('');

  const destination = useMapStore((s) => s.destination);
  const itinerary = useTripStore((s) => s.itinerary);
  const originCity = useTripStore((s) => s.originCity);
  const setOriginCity = useTripStore((s) => s.setOriginCity);
  const setTransportOptions = useTripStore((s) => s.setTransportOptions);

  const hasItinerary = itinerary && itinerary.length > 0;
  const activeOrigin = customOrigin.trim() || originCity || 'Bangalore';

  useEffect(() => {
    if (hasItinerary && originCity && !transportData && !loading) {
      fetchTransport(originCity);
    }
  }, [hasItinerary, originCity]);

  if (!hasItinerary) return null;

  async function fetchTransport(origin) {
    if (!origin || origin.length < 2) return;
    setLoading(true);
    try {
      const destCenter = destination?.center;
      const res = await api.post('/api/trip/transport', {
        origin: origin,
        dest_lat: destCenter?.[1] || 15.49,
        dest_lng: destCenter?.[0] || 73.83,
        destination_name: destination?.place_name?.split(',')[0] || 'destination',
      });

      const data = res.data || res;
      setTransportData(data);
      setOriginCity(origin);
      setTransportOptions(data.options || []);
    } catch (err) {
      console.error('Transport search failed:', err);
    } finally {
      setLoading(false);
    }
  }

  const handleSearch = () => {
    if (activeOrigin.length >= 2) {
      fetchTransport(activeOrigin);
    }
  };

  return (
    <div className="mt-6">
      <span className="font-inter text-label-sm text-on-surface-variant uppercase tracking-widest font-semibold block mb-3">
        Inter-City Transport
      </span>

      {/* Origin Input */}
      <div className="flex gap-2 mb-3">
        <div className="flex-1 relative">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[18px]">
            trip_origin
          </span>
          <input
            type="text"
            value={customOrigin || originCity}
            onChange={(e) => setCustomOrigin(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            placeholder="Starting city (e.g., Bangalore)"
            className="w-full pl-9 pr-3 py-2 rounded-xl text-xs font-inter
              bg-surface-container-low border border-outline-variant/30 text-on-surface
              placeholder-on-surface-variant/50 focus:outline-none focus:border-primary"
          />
        </div>
        <button
          type="button"
          onClick={handleSearch}
          disabled={loading || activeOrigin.length < 2}
          className="px-4 py-2 rounded-xl text-xs font-inter font-semibold
            bg-primary text-on-primary hover:bg-inverse-surface transition-all cursor-pointer disabled:opacity-50"
        >
          {loading ? '...' : 'Search'}
        </button>
      </div>

      {/* Results */}
      {transportData && (
        <div className="space-y-3">
          <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/30">
            <span className="material-symbols-outlined text-secondary text-[20px]">near_me</span>
            <div>
              <p className="font-inter text-xs font-bold text-primary">
                {transportData.distance_km} km from {originCity}
              </p>
              <p className="font-inter text-[11px] text-on-surface-variant capitalize">
                {transportData.distance_category} journey
                {transportData.recommended_entry_point && ` • Hub: ${transportData.recommended_entry_point}`}
              </p>
            </div>
          </div>

          {transportData.options?.map((opt, i) => {
            const meta = MODE_META[opt.mode] || MODE_META.bus;
            return (
              <div
                key={i}
                className="p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/30 shadow-sm hover:border-outline-variant transition-all"
              >
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-2">
                    <span className={`material-symbols-outlined text-[20px] ${meta.color}`}>
                      {meta.icon}
                    </span>
                    <p className="font-inter text-xs font-bold text-primary">{opt.name}</p>
                  </div>
                  <span className="font-inter text-label-sm font-semibold text-secondary">{opt.duration}</span>
                </div>

                <div className="flex items-center justify-between text-xs text-on-surface-variant mt-2">
                  <span className="font-bold text-primary">{opt.price_range}</span>
                  <span>{opt.frequency}</span>
                </div>

                {opt.booking_platform && (
                  <p className="font-inter text-[11px] text-on-surface-variant mt-2 pt-2 border-t border-outline-variant/20">
                    📲 Book via: <span className="font-medium text-primary">{opt.booking_platform}</span>
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}