// RouteInfo.jsx — Stitch floating route summary pill (centered over map)
import useTripStore from '../store/tripStore';

export default function RouteInfo() {
  const route = useTripStore((s) => s.route);
  if (!route) return null;

  const km = route.total_distance_km?.toFixed(1);
  const mins = route.total_duration_minutes;
  const hrs = Math.floor(mins / 60);
  const rem = Math.round(mins % 60);

  return (
    <div className="absolute top-20 sm:top-24 left-1/2 -translate-x-1/2 z-20
      bg-surface-container-lowest/90 backdrop-blur-md px-3 py-2 sm:px-6 sm:py-3 rounded-full
      shadow-[0_4px_24px_rgba(0,0,0,0.08)] flex items-center gap-2 sm:gap-4
      transition-transform hover:scale-[1.02] border border-outline-variant/20 max-w-[calc(100vw-2rem)]">
      <div className="flex items-center gap-1.5 sm:gap-2">
        <span className="material-symbols-outlined text-primary text-[16px] sm:text-[20px]">route</span>
        <span className="font-inter text-[11px] sm:text-label-md text-on-surface">{km} km</span>
      </div>
      <div className="w-1 h-1 bg-outline-variant rounded-full" />
      <div className="flex items-center gap-1.5 sm:gap-2">
        <span className="material-symbols-outlined text-primary text-[16px] sm:text-[20px]">directions_car</span>
        <span className="font-inter text-[11px] sm:text-label-md text-on-surface">
          {hrs > 0 ? `${hrs}h ${rem}m` : `${rem} min`}
        </span>
      </div>
    </div>
  );
}