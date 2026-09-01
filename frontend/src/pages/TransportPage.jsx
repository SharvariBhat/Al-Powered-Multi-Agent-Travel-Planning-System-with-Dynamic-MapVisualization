import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import api from '../services/api';
import useMapStore from '../store/mapStore';
import useTripStore from '../store/tripStore';

const MODE_META = {
  flight: { icon: 'flight', color: 'text-sky-600', bg: 'bg-sky-50' },
  train: { icon: 'train', color: 'text-amber-700', bg: 'bg-amber-50' },
  bus: { icon: 'directions_bus', color: 'text-emerald-700', bg: 'bg-emerald-50' },
  car: { icon: 'directions_car', color: 'text-indigo-700', bg: 'bg-indigo-50' },
  cab: { icon: 'local_taxi', color: 'text-yellow-700', bg: 'bg-yellow-50' },
};

export default function TransportPage() {
  const navigate = useNavigate();

  const destination = useMapStore((s) => s.destination);
  const selectedPlaces = useTripStore((s) => s.selectedPlaces);
  const numDays = useTripStore((s) => s.numDays);
  const numPeople = useTripStore((s) => s.numPeople);
  const budgetPref = useTripStore((s) => s.budgetPref);
  const originCity = useTripStore((s) => s.originCity);

  const setOriginCity = useTripStore((s) => s.setOriginCity);
  const setNumDays = useTripStore((s) => s.setNumDays);
  const setNumPeople = useTripStore((s) => s.setNumPeople);
  const setBudgetPref = useTripStore((s) => s.setBudgetPref);
  const setDestination = useMapStore((s) => s.setDestination);

  const [source, setSource] = useState(originCity || '');
  const [destinationName, setDestinationName] = useState(
    destination?.place_name?.split(',')[0] || 'Goa'
  );
  const [sourceSuggestions, setSourceSuggestions] = useState([]);
  const [destinationSuggestions, setDestinationSuggestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [transportData, setTransportData] = useState(null);

  useEffect(() => {
    if (destination?.place_name) {
      setDestinationName(destination.place_name.split(',')[0]);
    }
  }, [destination]);

  useEffect(() => {
    const query = source.trim();
    if (query.length < 2) {
      setSourceSuggestions([]);
      return;
    }

    const timeout = setTimeout(async () => {
      try {
        const res = await api.get('/api/city/search', { params: { q: query } });
        setSourceSuggestions(res.results || []);
      } catch (error) {
        setSourceSuggestions([]);
      }
    }, 200);

    return () => clearTimeout(timeout);
  }, [source]);

  useEffect(() => {
    const query = destinationName.trim();
    if (query.length < 2) {
      setDestinationSuggestions([]);
      return;
    }

    const timeout = setTimeout(async () => {
      try {
        const res = await api.get('/api/city/search', { params: { q: query } });
        setDestinationSuggestions(res.results || []);
      } catch (error) {
        setDestinationSuggestions([]);
      }
    }, 200);

    return () => clearTimeout(timeout);
  }, [destinationName]);

  const handleSelectSourceSuggestion = (item) => {
    const label = item.place_name?.split(',')[0] || item.name || item.display_name || source;
    setSource(label);
    setSourceSuggestions([]);
    setOriginCity(label);
  };

  const handleSelectDestinationSuggestion = (item) => {
    const label = item.place_name?.split(',')[0] || item.name || item.display_name || destinationName;
    setDestinationName(label);
    setDestinationSuggestions([]);
    setDestination({
      place_name: item.place_name || label,
      center: item.center || [73.83, 15.49],
      bbox: item.bbox || [73.68, 14.9, 74.34, 15.8],
    });
  };

  const handleSearch = async () => {
    const normalizedSource = source.trim();
    const normalizedDestination = destinationName.trim();

    if (!normalizedSource || !normalizedDestination) {
      return;
    }

    setOriginCity(normalizedSource);
    setNumDays(numDays);
    setNumPeople(numPeople);
    setBudgetPref(budgetPref);
    setDestination({
      place_name: `${normalizedDestination}, India`,
      center: destination?.center || [73.83, 15.49],
      bbox: destination?.bbox || [73.68, 14.9, 74.34, 15.8],
    });

    setLoading(true);

    try {
      const res = await api.post('/api/trip/transport', {
        origin: normalizedSource,
        dest_lat: destination?.center?.[1] || 15.49,
        dest_lng: destination?.center?.[0] || 73.83,
        destination_name: normalizedDestination,
      });

      const data = res.data?.data || res.data || res;
      setTransportData(data);
    } catch (error) {
      console.error('Transport search failed:', error);
      setTransportData(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full bg-surface pt-24 pb-12">
      <div className="mx-auto max-w-6xl px-6 md:px-10">
        <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <h1 className="font-epilogue text-headline-md font-bold tracking-tight text-primary uppercase">
            Inter-City Transport
          </h1>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('/plan')}
              className="rounded-full border border-outline-variant/40 bg-surface-container-low px-4 py-2 text-xs font-semibold text-on-surface-variant transition hover:text-primary"
            >
              Back to planner
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-outline-variant/30 bg-surface-container-low p-4 shadow-sm">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-[20px] text-on-surface-variant">
                trip_origin
              </span>
              <input
                type="text"
                value={source}
                onChange={(e) => setSource(e.target.value)}
                placeholder="Starting city (e.g., Bangalore)"
                className="w-full rounded-xl border border-outline-variant/30 bg-surface py-3 pl-12 pr-4 font-inter text-sm text-on-surface placeholder:text-on-surface-variant/70 focus:border-primary focus:outline-none"
              />

              {sourceSuggestions.length > 0 && (
                <div className="absolute left-0 right-0 top-full z-20 mt-2 rounded-xl border border-outline-variant/30 bg-surface shadow-lg">
                  {sourceSuggestions.map((item, idx) => (
                    <button
                      key={`${item.place_name || item.name || 'source'}-${idx}`}
                      type="button"
                      onClick={() => handleSelectSourceSuggestion(item)}
                      className="block w-full border-b border-outline-variant/20 px-4 py-2 text-left text-sm text-on-surface hover:bg-surface-container-low last:border-b-0"
                    >
                      {item.place_name || item.name || 'Location'}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="relative flex-1">
              <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-[20px] text-on-surface-variant">
                location_on
              </span>
              <input
                type="text"
                value={destinationName}
                onChange={(e) => setDestinationName(e.target.value)}
                placeholder="Destination city"
                className="w-full rounded-xl border border-outline-variant/30 bg-surface py-3 pl-12 pr-4 font-inter text-sm text-on-surface placeholder:text-on-surface-variant/70 focus:border-primary focus:outline-none"
              />

              {destinationSuggestions.length > 0 && (
                <div className="absolute left-0 right-0 top-full z-20 mt-2 rounded-xl border border-outline-variant/30 bg-surface shadow-lg">
                  {destinationSuggestions.map((item, idx) => (
                    <button
                      key={`${item.place_name || item.name || 'destination'}-${idx}`}
                      type="button"
                      onClick={() => handleSelectDestinationSuggestion(item)}
                      className="block w-full border-b border-outline-variant/20 px-4 py-2 text-left text-sm text-on-surface hover:bg-surface-container-low last:border-b-0"
                    >
                      {item.place_name || item.name || 'Location'}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleSearch}
              disabled={loading || !source.trim() || !destinationName.trim()}
              className="rounded-xl bg-primary px-7 py-3 font-inter text-sm font-semibold text-on-primary transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? 'Searching...' : 'Search'}
            </button>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-4 rounded-2xl border border-outline-variant/30 bg-surface-container-low p-4 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <label className="font-inter text-[10px] font-semibold uppercase tracking-[0.14em] text-on-surface-variant">
              Travelers
            </label>

            <div className="flex items-center gap-2 rounded-lg border border-outline-variant/30 bg-surface px-2 py-1">
              <button
                type="button"
                onClick={() => setNumPeople(Math.max(1, numPeople - 1))}
                className="flex h-7 w-7 items-center justify-center rounded-md border border-outline-variant/30 text-on-surface-variant hover:text-primary"
              >
                <span className="material-symbols-outlined text-[16px]">remove</span>
              </button>
              <span className="min-w-[22px] text-center font-inter text-label-md font-semibold text-primary">
                {numPeople}
              </span>
              <button
                type="button"
                onClick={() => setNumPeople(Math.min(10, numPeople + 1))}
                className="flex h-7 w-7 items-center justify-center rounded-md border border-outline-variant/30 text-on-surface-variant hover:text-primary"
              >
                <span className="material-symbols-outlined text-[16px]">add</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="font-inter text-[10px] font-semibold uppercase tracking-[0.14em] text-on-surface-variant">
              Duration
            </label>

            <div className="flex items-center gap-2 rounded-lg border border-outline-variant/30 bg-surface px-2 py-1">
              <button
                type="button"
                onClick={() => setNumDays(Math.max(1, numDays - 1))}
                className="flex h-7 w-7 items-center justify-center rounded-md border border-outline-variant/30 text-on-surface-variant hover:text-primary"
              >
                <span className="material-symbols-outlined text-[16px]">remove</span>
              </button>
              <span className="min-w-[22px] text-center font-inter text-label-md font-semibold text-primary">
                {numDays}
              </span>
              <button
                type="button"
                onClick={() => setNumDays(Math.min(10, numDays + 1))}
                className="flex h-7 w-7 items-center justify-center rounded-md border border-outline-variant/30 text-on-surface-variant hover:text-primary"
              >
                <span className="material-symbols-outlined text-[16px]">add</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="font-inter text-[10px] font-semibold uppercase tracking-[0.14em] text-on-surface-variant">
              Budget
            </label>

            <select
              value={budgetPref}
              onChange={(e) => setBudgetPref(e.target.value)}
              className="rounded-lg border border-outline-variant/30 bg-surface px-3 py-2 font-inter text-sm text-on-surface focus:border-primary focus:outline-none"
            >
              <option value="budget">Budget</option>
              <option value="moderate">Moderate</option>
              <option value="luxury">Luxury</option>
            </select>
          </div>
        </div>

        <div className="mt-8 flex items-center justify-between gap-4">
          <p className="font-epilogue text-headline-sm font-bold uppercase tracking-tight text-primary">
            Explore Highlights ({selectedPlaces.length})
          </p>

          <p className="font-inter text-label-md text-on-surface-variant">
            {selectedPlaces.length}/5 Selected
          </p>
        </div>

        <div className="mt-6 space-y-4">
          {transportData ? (
            <>
              <div className="rounded-2xl border border-outline-variant/30 bg-surface-container-low p-4">
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-[22px] text-secondary">near_me</span>
                  <div>
                    <p className="font-inter text-sm font-bold text-primary">
                      {transportData.distance_km} km from {source}
                    </p>
                    <p className="font-inter text-xs text-on-surface-variant capitalize">
                      {transportData.distance_category} journey
                      {transportData.recommended_entry_point && ` • ${transportData.recommended_entry_point}`}
                    </p>
                  </div>
                </div>
              </div>

              {transportData.options?.map((option, index) => {
                const meta = MODE_META[option.mode] || MODE_META.bus;

                return (
                  <div
                    key={`${option.name}-${index}`}
                    className="rounded-2xl border border-outline-variant/30 bg-surface-container-lowest p-4 shadow-sm"
                  >
                    <div className="mb-2 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className={`material-symbols-outlined text-[20px] ${meta.color}`}>
                          {meta.icon}
                        </span>
                        <span className="font-inter text-sm font-bold text-primary">{option.name}</span>
                      </div>

                      <span className="font-inter text-sm font-semibold text-secondary">{option.duration}</span>
                    </div>

                    <div className="flex items-center justify-between text-xs text-on-surface-variant">
                      <span className="font-bold text-primary">{option.price_range}</span>
                      <span>{option.frequency}</span>
                    </div>

                    {option.booking_platform && (
                      <p className="mt-3 border-t border-outline-variant/20 pt-3 text-[11px] text-on-surface-variant">
                        Book via <span className="font-semibold text-primary">{option.booking_platform}</span>
                      </p>
                    )}
                  </div>
                );
              })}
            </>
          ) : (
            <div className="rounded-2xl border border-dashed border-outline-variant/40 bg-surface-container-low p-8 text-center text-on-surface-variant">
              <p className="font-inter text-sm">
                Search a route to view available inter-city transport options.
              </p>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
