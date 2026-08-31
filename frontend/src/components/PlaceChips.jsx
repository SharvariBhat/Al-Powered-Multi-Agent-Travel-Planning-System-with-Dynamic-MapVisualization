// PlaceChips.jsx — Light editorial place chips
import useTripStore from '../store/tripStore';

export default function PlaceChips() {
  const selectedPlaces = useTripStore((s) => s.selectedPlaces);
  const removePlace = useTripStore((s) => s.removePlace);
  const clearPlaces = useTripStore((s) => s.clearPlaces);

  if (selectedPlaces.length === 0) return null;

  return (
    <div className="mb-4">
      <div className="flex items-center justify-between mb-3">
        <span className="font-inter text-label-sm text-on-surface-variant uppercase tracking-widest">
          Selected Places ({selectedPlaces.length}/5)
        </span>
        <button
          onClick={clearPlaces}
          className="font-inter text-label-sm text-secondary hover:text-on-secondary-container transition-colors cursor-pointer"
        >
          Clear All
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {selectedPlaces.map((place) => (
          <div
            key={place.id}
            className="group flex items-center gap-2 px-3 py-2 rounded-full
              bg-surface-container-low border border-outline-variant/30
              hover:border-secondary/30 transition-all"
          >
            <span className="material-symbols-outlined text-secondary text-[14px]">location_on</span>
            <span className="font-inter text-[13px] font-medium text-on-surface">
              {place.name}
            </span>
            <button
              onClick={() => removePlace(place.id)}
              className="w-5 h-5 rounded-full flex items-center justify-center
                text-on-surface-variant hover:bg-error/10 hover:text-error transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[14px]">close</span>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}