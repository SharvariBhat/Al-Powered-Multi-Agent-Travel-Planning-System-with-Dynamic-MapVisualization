// Shows selected places as small removable tags/chips

import useTripStore from '../store/tripStore';
import { CATEGORY_COLORS } from '../utils/constants';

export default function PlaceChips() {
  const selectedPlaces = useTripStore(
    (s) => s.selectedPlaces
  );

  const removePlace = useTripStore(
    (s) => s.removePlace
  );

  if (selectedPlaces.length === 0) {
    return null;
  }

  return (
    <div className="mt-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-xs font-semibold text-brand-dim uppercase tracking-wider">
          Selected Places
        </h3>

        <span className="text-xs text-brand-dim">
          {selectedPlaces.length}/5
        </span>
      </div>

      {/* Chips */}
      <div className="flex flex-wrap gap-2">
        {selectedPlaces.map((place) => (
          <div
            key={place.id}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full
              bg-brand-card border border-brand-border
              text-sm text-brand-text group"
          >
            {/* Color dot */}
            <span
              className="w-2 h-2 rounded-full"
              style={{
                backgroundColor:
                  CATEGORY_COLORS[place.category] ||
                  '#6366f1',
              }}
            />

            {/* Name */}
            <span className="max-w-[120px] truncate">
              {place.name}
            </span>

            {/* Remove button */}
            <button
              onClick={() => removePlace(place.id)}
              className="text-brand-dim hover:text-red-400 ml-1
                cursor-pointer opacity-0
                group-hover:opacity-100 transition-opacity"
            >
              ×
            </button>
          </div>
        ))}
      </div>

      {/* Status text */}
      {selectedPlaces.length >= 2 ? (
        <p className="text-xs text-green-400 mt-2">
          ✓ Route planning available
        </p>
      ) : (
        <p className="text-xs text-brand-dim mt-2">
          Select at least 2 places to plan a route
        </p>
      )}
    </div>
  );
}