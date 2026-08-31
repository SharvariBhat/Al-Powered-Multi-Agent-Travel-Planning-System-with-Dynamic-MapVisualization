// PlacesList.jsx — Stitch light-editorial place discovery list
import { useState, useEffect } from 'react';
import useMapStore from '../store/mapStore';
import useTripStore from '../store/tripStore';
import useDebounce from '../hooks/useDebounce';
import api from '../services/api';

const CATEGORY_ICONS = {
  beach: 'water',
  fort: 'castle',
  temple: 'temple_buddhist',
  waterfall: 'waterfall_chart',
  market: 'shopping_bag',
  food: 'restaurant',
  nightlife: 'nightlife',
  nature: 'forest',
  cafe: 'local_cafe',
  museum: 'museum',
  park: 'park',
  attraction: 'pin_drop',
};

export default function PlacesList() {
  const [places, setPlaces] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);

  const destination = useMapStore((s) => s.destination);
  const bbox = useMapStore((s) => s.bbox);
  const selectedPlaces = useTripStore((s) => s.selectedPlaces);
  const addPlace = useTripStore((s) => s.addPlace);
  const removePlace = useTripStore((s) => s.removePlace);

  useEffect(() => {
    if (!bbox) {
      setPlaces([]);
      return;
    }
    const fetchPlaces = async () => {
      setLoading(true);
      try {
        const data = await api.get('/api/city/places', {
          params: { bbox: bbox.join(',') },
        });
        setPlaces(data.results || []);
      } catch (err) {
        console.error('Failed to fetch places:', err);
        setPlaces([]);
      } finally {
        setLoading(false);
      }
    };
    fetchPlaces();
  }, [bbox]);

  useEffect(() => {
    if (!debouncedSearch || debouncedSearch.length < 2 || !bbox) return;
    const doSearch = async () => {
      setLoading(true);
      try {
        const data = await api.get('/api/city/places/search', {
          params: { q: debouncedSearch, bbox: bbox.join(',') },
        });
        setPlaces(data.results || []);
      } catch (err) {
        console.error('Search failed:', err);
        setPlaces([]);
      } finally {
        setLoading(false);
      }
    };
    doSearch();
  }, [debouncedSearch, bbox]);

  useEffect(() => {
    setSearch('');
  }, [destination]);

  if (!destination) return null;

  const isSelected = (id) => selectedPlaces.some((p) => p.id === id);

  return (
    <div className="mt-5">
      <div className="flex items-center justify-between mb-3">
        <span className="font-inter text-label-sm text-on-surface-variant uppercase tracking-widest font-semibold">
          Explore Highlights ({places.length})
        </span>
        <span className="font-inter text-label-sm text-primary font-bold">
          {selectedPlaces.length}/5 Selected
        </span>
      </div>

      {/* Search within city */}
      <div className="relative mb-3">
        <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[18px]">
          search
        </span>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter attractions in this city..."
          className="w-full pl-9 pr-3 py-2 rounded-xl text-xs font-inter
            bg-surface-container-low border border-outline-variant/30 text-on-surface
            placeholder-on-surface-variant/50 focus:outline-none focus:border-primary"
        />
      </div>

      {loading && (
        <div className="flex items-center justify-center gap-2 py-6 text-xs text-on-surface-variant">
          <span className="material-symbols-outlined text-[18px] animate-spin">progress_activity</span>
          <span>Discovering authentic places...</span>
        </div>
      )}

      {!loading && (
        <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
          {places.map((place) => {
            const selected = isSelected(place.id);
            const icon = CATEGORY_ICONS[place.category] || 'location_on';

            return (
              <div
                key={place.id}
                onClick={() => (selected ? removePlace(place.id) : addPlace(place))}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-2xl cursor-pointer transition-all border ${
                  selected
                    ? 'bg-primary text-on-primary border-primary shadow-sm'
                    : 'bg-surface-container-lowest border-outline-variant/30 hover:border-outline-variant hover:bg-surface-container-low'
                }`}
              >
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                    selected ? 'bg-white/20 text-white' : 'bg-surface-container-high text-primary'
                  }`}
                >
                  <span className="material-symbols-outlined text-[15px]">{icon}</span>
                </div>

                <div className="flex-1 min-w-0">
                  <p className={`font-inter text-xs font-semibold truncate ${selected ? 'text-white' : 'text-primary'}`}>
                    {place.name}
                  </p>
                  <p className={`font-inter text-[11px] capitalize ${selected ? 'text-secondary-fixed-dim' : 'text-on-surface-variant'}`}>
                    {place.category}
                  </p>
                </div>

                <span
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                    selected
                      ? 'bg-secondary text-white'
                      : 'bg-surface-container text-on-surface-variant'
                  }`}
                >
                  <span className="material-symbols-outlined text-[14px]">
                    {selected ? 'check' : 'add'}
                  </span>
                </span>
              </div>
            );
          })}

          {places.length === 0 && (
            <p className="text-xs text-on-surface-variant text-center py-6">
              No specific places found for this area.
            </p>
          )}
        </div>
      )}
    </div>
  );
}