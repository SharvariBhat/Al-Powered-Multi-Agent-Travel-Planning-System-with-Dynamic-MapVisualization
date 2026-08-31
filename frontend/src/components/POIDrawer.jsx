// POIDrawer.jsx — Stitch light-editorial POI drawer
import useMapStore from '../store/mapStore';

const CATEGORY_ICONS = {
  beach: 'water',
  food: 'restaurant',
  nightlife: 'nightlife',
  nature: 'forest',
  temple: 'temple_buddhist',
  market: 'shopping_bag',
  cafe: 'local_cafe',
  fort: 'castle',
  waterfall: 'waterfall_chart',
};

export default function POIDrawer({ poi, onClose }) {
  const map = useMapStore((s) => s.map);
  if (!poi) return null;

  const icon = CATEGORY_ICONS[poi.category] || 'location_on';

  const handleNavigate = () => {
    if (poi.lat == null || poi.lng == null) return;
    const url = `https://www.google.com/maps/dir/?api=1&destination=${poi.lat},${poi.lng}&travelmode=driving`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleFocus = () => {
    if (!map || poi.lat == null || poi.lng == null) return;
    map.flyTo([poi.lat, poi.lng], 16, { animate: true, duration: 1.5 });
  };

  return (
    <div className="fixed inset-y-0 right-0 w-full md:w-[420px] bg-surface-container-lowest z-50 shadow-2xl flex flex-col pt-20 md:pt-0 border-l border-outline-variant/30 animate-fade-in">
      {/* Header */}
      <div className="px-6 pt-6 pb-4 border-b border-outline-variant/30 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-secondary/10 text-secondary flex items-center justify-center">
            <span className="material-symbols-outlined text-[20px]">{icon}</span>
          </div>
          <div>
            <h2 className="font-epilogue text-headline-md text-primary font-bold">{poi.name}</h2>
            <span className="font-inter text-label-sm text-secondary uppercase tracking-widest font-semibold">
              {poi.category}
            </span>
          </div>
        </div>
        <button
          onClick={onClose}
          className="w-8 h-8 rounded-full bg-surface-container-low flex items-center justify-center text-on-surface-variant hover:bg-surface-container transition-colors cursor-pointer"
        >
          <span className="material-symbols-outlined text-[18px]">close</span>
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {poi.travelTimeFromStay && (
          <div className="flex items-center gap-2 bg-surface-container-low px-4 py-2.5 rounded-xl text-xs font-semibold text-primary">
            <span className="material-symbols-outlined text-[18px] text-secondary">directions_car</span>
            <span>{poi.travelTimeFromStay} from your stay</span>
          </div>
        )}

        {poi.description && (
          <div>
            <span className="font-inter text-label-sm text-on-surface-variant uppercase tracking-wider font-semibold block mb-1">
              About
            </span>
            <p className="font-inter text-body-md text-on-surface leading-relaxed">
              {poi.description}
            </p>
          </div>
        )}

        {poi.bestTime && (
          <div className="p-4 rounded-2xl bg-surface-container-low border border-outline-variant/30">
            <span className="font-inter text-label-sm text-on-surface-variant uppercase tracking-wider block mb-1">
              Best Time to Visit
            </span>
            <p className="font-inter text-body-md font-semibold text-primary">{poi.bestTime}</p>
          </div>
        )}

        {poi.entryFee && (
          <div className="p-4 rounded-2xl bg-surface-container-low border border-outline-variant/30">
            <span className="font-inter text-label-sm text-on-surface-variant uppercase tracking-wider block mb-1">
              Entry / Fee
            </span>
            <p className="font-inter text-body-md font-semibold text-primary">{poi.entryFee}</p>
          </div>
        )}

        {poi.highlights && poi.highlights.length > 0 && (
          <div>
            <span className="font-inter text-label-sm text-on-surface-variant uppercase tracking-wider font-semibold block mb-2">
              Key Highlights
            </span>
            <div className="space-y-2">
              {poi.highlights.map((h, i) => (
                <div key={i} className="flex items-center gap-2 text-xs font-medium text-on-surface">
                  <span className="material-symbols-outlined text-secondary text-[16px]">check_circle</span>
                  <span>{h}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Footer Actions */}
      <div className="p-5 bg-surface-container-lowest border-t border-outline-variant/30 flex gap-2">
        <button
          onClick={handleFocus}
          className="flex-1 py-3 rounded-full font-inter text-label-sm font-semibold bg-surface-container-low hover:bg-surface-container text-primary transition-all flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <span className="material-symbols-outlined text-[16px]">center_focus_strong</span>
          <span>Locate</span>
        </button>

        <button
          onClick={handleNavigate}
          className="flex-2 py-3 rounded-full font-inter text-label-sm font-semibold bg-primary text-on-primary hover:bg-inverse-surface transition-all flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <span className="material-symbols-outlined text-[16px]">directions</span>
          <span>Directions</span>
        </button>
      </div>
    </div>
  );
}
