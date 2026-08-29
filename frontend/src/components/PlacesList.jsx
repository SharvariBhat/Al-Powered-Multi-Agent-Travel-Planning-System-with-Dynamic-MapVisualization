// Shows all POIs in the destination — click "+" to add as chip

import { useState, useEffect } from 'react';
import useMapStore from '../store/mapStore';
import useTripStore from '../store/tripStore';
import useDebounce from '../hooks/useDebounce';
import api from '../services/api';
import { CATEGORY_COLORS } from '../utils/constants';

export default function PlacesList() {
  const [places, setPlaces] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');

  const debouncedSearch = useDebounce(search, 300);

  const destination = useMapStore(
    (s) => s.destination
  );

  const bbox = useMapStore(
    (s) => s.bbox
  );

  const selectedPlaces = useTripStore(
    (s) => s.selectedPlaces
  );

  const addPlace = useTripStore(
    (s) => s.addPlace
  );

  // Fetch places when destination is selected
  useEffect(() => {
    if (!bbox) {
      setPlaces([]);
      return;
    }

    const fetchPlaces = async () => {
      setLoading(true);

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
      } finally {
        setLoading(false);
      }
    };

    fetchPlaces();
  }, [bbox]);

  // Search within city
  useEffect(() => {
    if (
      !debouncedSearch ||
      debouncedSearch.length < 2 ||
      !bbox
    ) {
      return;
    }

    const doSearch = async () => {
      setLoading(true);

      try {
        const data = await api.get(
          '/api/city/places/search',
          {
            params: {
              q: debouncedSearch,
              bbox: bbox.join(','),
            },
          }
        );

        setPlaces(data.results || []);
      } catch (err) {
        console.error(
          'Search failed:',
          err
        );

        setPlaces([]);
      } finally {
        setLoading(false);
      }
    };

    doSearch();
  }, [debouncedSearch, bbox]);

  // Reset search when destination changes
  useEffect(() => {
    setSearch('');
  }, [destination]);

  if (!destination) {
    return null;
  }

  const isSelected = (id) =>
    selectedPlaces.some(
      (place) => place.id === id
    );

  return (
    <div className="mt-5">
      <h3 className="text-xs font-semibold text-brand-dim uppercase tracking-wider mb-3">
        Places to Visit
      </h3>

      {/* Search within city */}
      <input
        type="text"
        value={search}
        onChange={(e) =>
          setSearch(e.target.value)
        }
        placeholder="Find a specific place..."
        className="w-full px-3 py-2 rounded-lg text-sm mb-3
          bg-brand-card border border-brand-border
          text-brand-text placeholder-brand-dim
          focus:outline-none focus:border-brand-blue/40"
      />

      {/* Loading */}
      {loading && (
        <p className="text-sm text-brand-dim text-center py-4 animate-pulse">
          ⏳ Discovering places...
        </p>
      )}

      {/* Place list */}
      {!loading && (
        <div className="space-y-2 max-h-[300px] overflow-y-auto">
          {places.map((place) => {
            const selected = isSelected(
              place.id
            );

            return (
              <div
                key={place.id}
                onClick={() =>
                  !selected &&
                  addPlace(place)
                }
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg
                  cursor-pointer transition-all
                  ${
                    selected
                      ? 'bg-brand-blue/15 border border-brand-blue/30'
                      : 'bg-brand-card/40 border border-brand-border/30 hover:bg-brand-card/70'
                  }`}
              >
                {/* Category color dot */}
                <span
                  className="w-3 h-3 rounded-full flex-shrink-0"
                  style={{
                    backgroundColor:
                      CATEGORY_COLORS[
                        place.category
                      ] || '#6366f1',
                  }}
                />

                {/* Name */}
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-brand-text font-medium truncate">
                    {place.name}
                  </p>

                  <p className="text-xs text-brand-dim capitalize">
                    {place.category}
                  </p>
                </div>

                {/* Add / Selected indicator */}
                {selected ? (
                  <span className="text-brand-blue text-xs font-medium">
                    ✓
                  </span>
                ) : (
                  <span className="text-brand-dim hover:text-brand-blue text-lg">
                    +
                  </span>
                )}
              </div>
            );
          })}

          {places.length === 0 && (
            <p className="text-sm text-brand-dim text-center py-4">
              No places found
            </p>
          )}
        </div>
      )}
    </div>
  );
}