// SearchBar.jsx — Stitch floating pill search with Nominatim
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
  const debouncedQuery = useDebounce(query, 800);
  const dropdownRef = useRef(null);

  const map = useMapStore((s) => s.map);
  const destination = useMapStore((s) => s.destination);
  const setDestination = useMapStore((s) => s.setDestination);
  const clearDestination = useMapStore((s) => s.clearDestination);
  const clearPlaces = useTripStore((s) => s.clearPlaces);

  useEffect(() => {
    if (debouncedQuery.length < 2) {
      setResults([]);
      setShowDropdown(false);
      return;
    }
    const fetchResults = async () => {
      setLoading(true);
      try {
        const data = await api.get('/api/city/search', { params: { q: debouncedQuery } });
        setResults(data.results || []);
        setShowDropdown(true);
      } catch {
        setResults([]);
        setShowDropdown(false);
      } finally {
        setLoading(false);
      }
    };
    fetchResults();
  }, [debouncedQuery]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (result) => {
    setQuery(result.place_name.split(',')[0]);
    setShowDropdown(false);
    setDestination(result);
    clearPlaces();
    if (map) {
      if (result.bbox) {
        const [west, south, east, north] = result.bbox;
        map.fitBounds([[south, west], [north, east]], { padding: [60, 60], animate: true, duration: 2 });
      } else if (result.center) {
        const [lng, lat] = result.center;
        map.flyTo([lat, lng], 12, { animate: true, duration: 2 });
      }
    }
  };

  const handleClear = () => {
    setQuery('');
    setResults([]);
    setShowDropdown(false);
    clearDestination();
    clearPlaces();
    if (map) {
      map.flyTo([20.5937, 78.9629], 5, { animate: true, duration: 2 });
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Search Pill */}
      <div className="bg-surface rounded-full shadow-[0_4px_24px_rgba(0,0,0,0.06)] p-1.5 flex items-center gap-2
        transition-all duration-300 hover:shadow-[0_8px_32px_rgba(0,0,0,0.1)] border border-outline-variant/30">

        <div className="w-10 h-10 flex items-center justify-center rounded-full bg-surface-container-low text-on-surface-variant shrink-0">
          <span className="material-symbols-outlined text-[20px]">search</span>
        </div>

        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => results.length > 0 && setShowDropdown(true)}
          placeholder="Where are you going?"
          className="flex-1 bg-transparent border-none focus:outline-none
            font-epilogue text-[18px] font-medium text-on-surface placeholder-on-surface-variant/50 h-full py-1.5"
        />

        {loading && (
          <div className="w-10 h-10 flex items-center justify-center text-on-surface-variant">
            <span className="material-symbols-outlined text-[20px] animate-spin">progress_activity</span>
          </div>
        )}

        {!loading && query && (
          <button
            onClick={handleClear}
            className="w-10 h-10 flex items-center justify-center rounded-full
              text-on-surface-variant hover:bg-surface-container-high transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        )}

        {!loading && !query && (
          <button className="px-5 py-2.5 bg-secondary rounded-full flex items-center justify-center
            transition-transform hover:scale-105 shadow-[0_4px_16px_rgba(174,47,52,0.3)] shrink-0 cursor-pointer">
            <span className="font-inter text-label-md text-on-secondary tracking-widest uppercase">Explore</span>
          </button>
        )}
      </div>

      {/* Dropdown Results */}
      {showDropdown && results.length > 0 && (
        <div className="absolute top-full left-0 right-0 mt-3 z-50
          bg-surface-container-lowest rounded-xl overflow-hidden
          shadow-[0_8px_32px_rgba(0,0,0,0.1)] border border-outline-variant/30">
          {results.map((r, i) => (
            <button
              key={`${r.place_name}-${i}`}
              onClick={() => handleSelect(r)}
              className="w-full px-5 py-3.5 text-left flex items-center gap-3
                hover:bg-surface-container-low transition-colors cursor-pointer
                border-b border-outline-variant/20 last:border-0"
            >
              <div className="w-8 h-8 rounded-full bg-secondary/10 flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-secondary text-[16px]">location_on</span>
              </div>
              <div>
                <p className="font-inter text-[14px] font-semibold text-on-surface">
                  {r.place_name.split(',')[0]}
                </p>
                <p className="font-inter text-label-sm text-on-surface-variant">
                  {r.state || r.place_name.split(',').slice(1).join(',').trim()}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Selected Destination Badge */}
      {destination && !showDropdown && (
        <div className="mt-4 flex items-center gap-3 px-4 py-3 rounded-xl
          bg-surface-container-low border border-outline-variant/30">
          <span className="material-symbols-outlined text-secondary text-[20px]">pin_drop</span>
          <span className="font-inter text-[14px] font-semibold text-on-surface flex-1">
            {destination.place_name.split(',')[0]}
          </span>
          {destination.state && (
            <span className="font-inter text-label-sm text-on-surface-variant">
              {destination.state}
            </span>
          )}
        </div>
      )}
    </div>
  );
}