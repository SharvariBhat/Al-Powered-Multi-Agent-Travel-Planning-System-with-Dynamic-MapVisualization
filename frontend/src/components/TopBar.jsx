// frontend/src/components/TopBar.jsx
// Clean header bar with branding + trip summary

import useTripStore from '../store/tripStore';
import useMapStore from '../store/mapStore';

export default function TopBar({ onBackToSetup }) {
  const originCity = useTripStore((s) => s.originCity);
  const numDays = useTripStore((s) => s.numDays);
  const numPeople = useTripStore((s) => s.numPeople);
  const budgetPref = useTripStore((s) => s.budgetPref);
  const destination = useMapStore((s) => s.destination);

  const destName = destination?.place_name?.split(',')[0];

  const budgetIcon = { budget: '💰', moderate: '🏨', luxury: '✨' }[budgetPref] || '🏨';

  return (
    <header className="fixed top-0 left-0 right-0 z-30 h-14
      flex items-center justify-between px-4
      bg-slate-900/90 backdrop-blur-xl
      border-b border-slate-700/50">

      {/* Left: Logo + back */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBackToSetup}
          className="w-8 h-8 flex items-center justify-center rounded-lg
            bg-slate-800/80 border border-slate-700 text-slate-400
            hover:text-white hover:border-slate-500 transition-all cursor-pointer"
          title="Back to setup"
        >
          ←
        </button>

        <h1 className="text-lg font-bold"
          style={{
            background: 'linear-gradient(135deg, #338dff, #a855f7)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}>
          TripCraft
        </h1>
      </div>

      {/* Center: Trip summary */}
      <div className="flex items-center gap-2">
        {originCity && (
          <span className="px-2.5 py-1 rounded-lg text-xs font-medium
            bg-blue-500/10 border border-blue-500/20 text-blue-300">
            📍 {originCity}
          </span>
        )}

        {destName && (
          <>
            <span className="text-slate-600 text-xs">→</span>
            <span className="px-2.5 py-1 rounded-lg text-xs font-medium
              bg-emerald-500/10 border border-emerald-500/20 text-emerald-300">
              🎯 {destName}
            </span>
          </>
        )}
      </div>

      {/* Right: Trip details */}
      <div className="flex items-center gap-2">
        <span className="px-2 py-1 rounded-md text-xs
          bg-slate-800/80 border border-slate-700/50 text-slate-400">
          {numDays}D
        </span>
        <span className="px-2 py-1 rounded-md text-xs
          bg-slate-800/80 border border-slate-700/50 text-slate-400">
          👤 {numPeople}
        </span>
        <span className="px-2 py-1 rounded-md text-xs
          bg-slate-800/80 border border-slate-700/50 text-slate-400">
          {budgetIcon} {budgetPref}
        </span>
      </div>
    </header>
  );
}
