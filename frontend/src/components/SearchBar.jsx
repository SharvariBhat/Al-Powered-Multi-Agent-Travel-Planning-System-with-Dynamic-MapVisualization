// Type a city → debounce → call /api/city/search → show dropdown → select → map flies there

import { useState, useEffect, useRef } from 'react';
import useDebounce from '../hooks/useDebounce';
import useMapStore from '../store/mapStore';
import useTripStore from '../store/tripStore';
import api from '../services/api';

export default function SearchBar() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [loading, setLoading] = useState(false);

  const debouncedQuery = useDebounce(query, 300);
  const dropdownRef = useRef(null);

  const map = useMapStore((s) => s.map);
  const destination = useMapStore((s) => s.destination);
  const setDestination = useMapStore((s) => s.setDestination);
  const clearDestination = useMapStore((s) => s.clearDestination);

  const clearPlaces = useTripStore((s) => s.clearPlaces);

  // --- Fetch results when user stops typing ---
  useEffect(() => {
    if (debouncedQuery.length < 2) {
      setResults([]);
      setShowDropdown(false);
      return;
    }

    const fetchResults = async () => {
      setLoading(true);

      try {
        const data = await api.get(
          '/api/city/search',
          {
            params: {
              q: debouncedQuery,
            },
          }
        );

        setResults(data.results || []);
        setShowDropdown(true);
      } catch (err) {
        console.error('Search failed:', err);
        setResults([]);
        setShowDropdown(false);
      } finally {
        setLoading(false);
      }
    };

    fetchResults();
  }, [debouncedQuery]);

  // --- Close dropdown when clicking outside ---
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target)
      ) {
        setShowDropdown(false);
      }
    };

    document.addEventListener(
      'mousedown',
      handleClickOutside
    );

    return () => {
      document.removeEventListener(
        'mousedown',
        handleClickOutside
      );
    };
  }, []);

  // --- User picks a destination ---
  const handleSelect = (result) => {
    setQuery(
      result.place_name.split(',')[0]
    );

    setShowDropdown(false);

    setDestination(result);
    clearPlaces();

    // Backend coordinates:
    // [longitude, latitude]
    //
    // Leaflet coordinates:
    // [latitude, longitude]

    if (map) {
      if (result.bbox) {
        const [west, south, east, north] =
          result.bbox;

        map.fitBounds(
          [
            [south, west],
            [north, east],
          ],
          {
            padding: [60, 60],
            animate: true,
            duration: 2,
          }
        );
      } else if (result.center) {
        const [lng, lat] = result.center;

        map.flyTo(
          [lat, lng],
          12,
          {
            animate: true,
            duration: 2,
          }
        );
      }
    }
  };

  // --- Clear everything ---
  const handleClear = () => {
    setQuery('');
    setResults([]);
    setShowDropdown(false);

    clearDestination();
    clearPlaces();

    if (map) {
      map.flyTo(
        [22.59, 78.96],
        4.5,
        {
          animate: true,
          duration: 2,
        }
      );
    }
  };

  return (
    <div
      className="relative"
      ref={dropdownRef}
    >
      {/* Input Field */}
      <div className="relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-muted">
          🔍
        </span>

        <input
          type="text"
          value={query}
          onChange={(e) =>
            setQuery(e.target.value)
          }
          onFocus={() =>
            results.length > 0 &&
            setShowDropdown(true)
          }
          placeholder="Search any Indian destination..."
          className="w-full pl-10 pr-10 py-3 rounded-xl
            bg-brand-card border border-brand-border
            text-brand-text placeholder-brand-dim
            focus:outline-none focus:border-brand-blue/50
            text-sm transition-all"
        />

        {loading && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-sm">
            ⏳
          </span>
        )}

        {!loading && query && (
          <button
            onClick={handleClear}
            className="absolute right-3 top-1/2 -translate-y-1/2
              text-brand-muted hover:text-white cursor-pointer"
          >
            ✕
          </button>
        )}
      </div>

      {/* Dropdown */}
      {showDropdown &&
        results.length > 0 && (
          <div
            className="absolute top-full left-0 right-0 mt-2 z-50
              glass rounded-xl overflow-hidden shadow-2xl"
          >
            {results.map((r, i) => (
              <button
                key={`${r.place_name}-${i}`}
                onClick={() =>
                  handleSelect(r)
                }
                className="w-full px-4 py-3 text-left
                  flex items-center gap-3
                  hover:bg-brand-blue/10
                  transition-colors cursor-pointer
                  border-b border-brand-border/30
                  last:border-0"
              >
                <span className="text-brand-blue">
                  📍
                </span>

                <div>
                  <p className="text-sm font-medium text-brand-text">
                    {r.place_name.split(',')[0]}
                  </p>

                  <p className="text-xs text-brand-dim">
                    {r.state ||
                      r.place_name
                        .split(',')
                        .slice(1)
                        .join(',')
                        .trim()}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}

      {/* Selected Badge */}
      {destination &&
        !showDropdown && (
          <div
            className="mt-3 flex items-center gap-2 px-3 py-2 rounded-lg
              bg-brand-blue/10 border border-brand-blue/20"
          >
            <span>📍</span>

            <span className="text-sm text-brand-blue font-medium flex-1">
              {destination.place_name.split(',')[0]}
            </span>

            {destination.state && (
              <span className="text-xs text-brand-dim">
                {destination.state}
              </span>
            )}
          </div>
        )}
    </div>
  );
}