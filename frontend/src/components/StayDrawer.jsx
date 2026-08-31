// StayDrawer.jsx — Full-fidelity hotel detail drawer matching Stitch design screen ae8b78826cf74f8e8f399196ce863670
import useTripStore from '../store/tripStore';
import useMapStore from '../store/mapStore';

export default function StayDrawer({ stay, onClose, onSelect }) {
  const selectedStay = useTripStore((s) => s.selectedStay);
  const map = useMapStore((s) => s.map);

  if (!stay) return null;

  const isSelected =
    selectedStay?.name === stay.name &&
    selectedStay?.lat === stay.lat &&
    selectedStay?.lng === stay.lng;

  const score = Number(stay.centralityScore ?? 85);
  const rating = Number(stay.rating ?? 4.8);
  const price = stay.price_per_night_inr ?? stay.pricePerNight ?? 4500;
  const avgDistance = stay.average_distance_km ?? stay.distanceKm ?? 3.2;

  const handleNavigate = () => {
    if (stay.lat == null || stay.lng == null) return;
    const url = `https://www.google.com/maps/dir/?api=1&destination=${stay.lat},${stay.lng}&travelmode=driving`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleFocusOnMap = () => {
    if (!map || stay.lat == null || stay.lng == null) return;
    map.flyTo([stay.lat, stay.lng], 16, { animate: true, duration: 1.5 });
  };

  return (
    <div className="fixed inset-y-0 right-0 w-full md:w-[480px] bg-surface-container-lowest z-50 shadow-2xl flex flex-col pt-20 md:pt-0 animate-fade-in border-l border-outline-variant/30">
      {/* Header Image Area with Gradient Overlays */}
      <div className="relative h-64 shrink-0 bg-primary overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: `url('https://lh3.googleusercontent.com/aida-public/AB6AXuCpPjGUEQl-2kIahDD0TsceAZAQABuC5XzBPFRX_UXHWpiJutNuVuIJVKVl8Z20V2OAjXBE5BxQDH9uU8nkoWDlRyXt6fyfVLMUbklMH4_-SAAyfP1yXuGC80nwTGrvHz_rKN9xDYa0ITtmWhd6rIea-tCxde399Zk0glO0aLSkGmg1tq8rJOfxNTSpef2uDU8jTU8aZHmfWeE4C17DrNP0UwJ1rujIBaISnBSdgb0Ea0u1mf3rpzHnVg')`,
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-primary/95 via-primary/30 to-transparent" />

        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 left-5 w-9 h-9 bg-surface-container-lowest/30 backdrop-blur-md rounded-full flex items-center justify-center text-on-primary hover:bg-surface-container-lowest/50 transition-colors focus:outline-none cursor-pointer"
        >
          <span className="material-symbols-outlined text-[20px]">close</span>
        </button>

        {/* Image Overlay Header Text */}
        <div className="absolute bottom-5 left-6 right-6">
          <div className="flex justify-between items-end">
            <div>
              <div className="flex items-center gap-1 text-tertiary-fixed mb-1">
                {[1, 2, 3, 4].map((i) => (
                  <span key={i} className="material-symbols-outlined text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                    star
                  </span>
                ))}
                <span className="material-symbols-outlined text-[16px]">star_half</span>
                <span className="font-inter text-label-sm text-on-primary ml-1">({rating.toFixed(1)})</span>
              </div>
              <h2 className="font-epilogue text-headline-xl text-on-primary leading-tight font-bold">
                {stay.name || 'Boutique Stay'}
              </h2>
            </div>
            <div className="text-right">
              <div className="font-epilogue text-headline-lg text-on-primary font-bold">
                ₹{Number(price).toLocaleString('en-IN')}
              </div>
              <div className="font-inter text-label-sm text-on-primary/80">per night</div>
            </div>
          </div>
        </div>
      </div>

      {/* Scrollable Content */}
      <div className="flex-grow overflow-y-auto p-6 space-y-6">
        {/* AI Recommendation Card ("Why this stay?") */}
        <div className="bg-surface-container-low rounded-2xl p-5 border-l-4 border-secondary relative overflow-hidden">
          <div className="flex items-start gap-3 relative z-10">
            <span className="material-symbols-outlined text-secondary text-[24px]" style={{ fontVariationSettings: "'FILL' 1" }}>
              auto_awesome
            </span>
            <div>
              <h4 className="font-inter text-label-md text-on-surface font-semibold mb-1">Why this stay?</h4>
              <p className="font-inter text-body-md text-on-surface-variant italic leading-relaxed">
                "{stay.reason || `Centrally located with a ${score}/100 location score relative to your selected places, minimizing driving detours.`}"
              </p>
            </div>
          </div>
        </div>

        {/* Centrality and Distance */}
        <div className="grid grid-cols-2 gap-4">
          <div className="p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/30">
            <span className="font-inter text-label-sm text-on-surface-variant uppercase tracking-wider block mb-1">
              Centrality Score
            </span>
            <p className="font-epilogue text-headline-lg text-primary font-bold">
              {score}<span className="text-sm font-normal text-on-surface-variant">/100</span>
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/30">
            <span className="font-inter text-label-sm text-on-surface-variant uppercase tracking-wider block mb-1">
              Avg. Detour Distance
            </span>
            <p className="font-epilogue text-headline-lg text-primary font-bold">
              {Number(avgDistance).toFixed(1)} <span className="text-sm font-normal text-on-surface-variant">km</span>
            </p>
          </div>
        </div>

        {/* Details Grid */}
        <div className="grid grid-cols-2 gap-y-4 gap-x-4 py-4 border-y border-outline-variant/30">
          <div>
            <div className="font-inter text-label-sm text-on-surface-variant uppercase tracking-wider mb-0.5">Check-in</div>
            <div className="font-inter text-body-md font-semibold text-on-surface">2:00 PM</div>
          </div>
          <div>
            <div className="font-inter text-label-sm text-on-surface-variant uppercase tracking-wider mb-0.5">Check-out</div>
            <div className="font-inter text-body-md font-semibold text-on-surface">11:00 AM</div>
          </div>
          <div>
            <div className="font-inter text-label-sm text-on-surface-variant uppercase tracking-wider mb-0.5">Type</div>
            <div className="font-inter text-body-md font-semibold text-on-surface capitalize">{stay.type?.replace('_', ' ') || 'Hotel'}</div>
          </div>
          <div>
            <div className="font-inter text-label-sm text-on-surface-variant uppercase tracking-wider mb-0.5">Cancellation</div>
            <div className="font-inter text-body-md font-semibold text-secondary">Free cancellation</div>
          </div>
        </div>

        {/* Amenities */}
        <div>
          <h3 className="font-epilogue text-headline-md text-on-surface font-bold mb-3">Amenities</h3>
          <div className="grid grid-cols-2 gap-3 text-on-surface-variant">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px]">wifi</span>
              <span className="font-inter text-body-md">High-speed WiFi</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px]">pool</span>
              <span className="font-inter text-body-md">Swimming Pool</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px]">restaurant</span>
              <span className="font-inter text-body-md">Dining & Bar</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px]">spa</span>
              <span className="font-inter text-body-md">Spa & Wellness</span>
            </div>
          </div>
        </div>
      </div>

      {/* Sticky Bottom Actions */}
      <div className="p-5 bg-surface-container-lowest border-t border-outline-variant/30 shrink-0 space-y-2">
        <button
          onClick={handleNavigate}
          className="w-full py-3 rounded-full font-inter text-label-sm uppercase tracking-wider font-semibold bg-surface-container-low hover:bg-surface-container text-primary transition-all flex items-center justify-center gap-2 cursor-pointer border border-outline-variant/30"
        >
          <span className="material-symbols-outlined text-[18px]">directions</span>
          <span>Open Google Maps Directions</span>
        </button>

        <div className="flex gap-2">
          <button
            onClick={handleFocusOnMap}
            className="flex-1 py-3 rounded-full font-inter text-label-sm font-semibold bg-surface-container-low hover:bg-surface-container text-primary transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">center_focus_strong</span>
            <span>Locate</span>
          </button>

          <button
            onClick={() => onSelect(stay)}
            disabled={isSelected}
            className="flex-2 py-3 rounded-full font-inter text-label-md font-semibold bg-secondary text-on-secondary shadow-md hover:bg-secondary-container hover:text-on-secondary-container transition-all cursor-pointer disabled:opacity-75 disabled:cursor-default"
          >
            {isSelected ? '✓ Selected Stay' : 'Select for Itinerary'}
          </button>
        </div>
      </div>
    </div>
  );
}