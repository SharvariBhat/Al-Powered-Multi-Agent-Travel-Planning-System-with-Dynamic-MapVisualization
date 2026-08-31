// frontend/src/components/StepProgress.jsx
// Bottom progress bar showing current planning step

import useTripStore from '../store/tripStore';
import useMapStore from '../store/mapStore';

const STEPS = [
  { key: 'destination', label: 'Destination', icon: '📍' },
  { key: 'places', label: 'Places', icon: '🏛️' },
  { key: 'route', label: 'Route', icon: '🛤️' },
  { key: 'stays', label: 'Stays', icon: '🏨' },
  { key: 'itinerary', label: 'Itinerary', icon: '📋' },
  { key: 'transport', label: 'Transport', icon: '🚀' },
];

export default function StepProgress({ onTransportClick }) {
  const destination = useMapStore((s) => s.destination);
  const selectedPlaces = useTripStore((s) => s.selectedPlaces);
  const route = useTripStore((s) => s.route);
  const recommendedStays = useTripStore((s) => s.recommendedStays) || [];
  const itinerary = useTripStore((s) => s.itinerary) || [];

  const getStepState = (key) => {
    switch (key) {
      case 'destination': return destination ? 'done' : 'active';
      case 'places': return selectedPlaces.length >= 2 ? 'done' : destination ? 'active' : 'locked';
      case 'route': return route ? 'done' : selectedPlaces.length >= 2 ? 'active' : 'locked';
      case 'stays': return recommendedStays.length > 0 ? 'done' : route ? 'active' : 'locked';
      case 'itinerary': return itinerary.length > 0 ? 'done' : recommendedStays.length > 0 ? 'active' : 'locked';
      case 'transport': return itinerary.length > 0 ? 'active' : 'locked';
      default: return 'locked';
    }
  };

  return (
    <div className="fixed bottom-0 left-0 right-0 z-30 h-12
      flex items-center justify-center gap-1
      bg-slate-900/90 backdrop-blur-xl
      border-t border-slate-700/50 px-4">

      {STEPS.map((step, i) => {
        const state = getStepState(step.key);
        const isTransport = step.key === 'transport';

        return (
          <div key={step.key} className="flex items-center">
            <button
              type="button"
              onClick={isTransport && state !== 'locked' ? onTransportClick : undefined}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium
                transition-all ${
                state === 'done'
                  ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-300'
                  : state === 'active'
                  ? isTransport
                    ? 'bg-gradient-to-r from-blue-600/20 to-purple-600/20 border border-blue-500/40 text-blue-300 cursor-pointer hover:border-blue-400 hover:bg-blue-500/20'
                    : 'bg-blue-500/15 border border-blue-500/30 text-blue-300'
                  : 'bg-slate-800/40 border border-slate-700/30 text-slate-600'
              }`}
            >
              <span className="text-sm">{step.icon}</span>
              <span className="hidden sm:inline">{step.label}</span>
              {state === 'done' && <span className="text-emerald-400">✓</span>}
            </button>

            {/* Connector line */}
            {i < STEPS.length - 1 && (
              <div className={`w-4 h-px mx-0.5 ${
                state === 'done' ? 'bg-emerald-500/40' : 'bg-slate-700/40'
              }`} />
            )}
          </div>
        );
      })}
    </div>
  );
}
