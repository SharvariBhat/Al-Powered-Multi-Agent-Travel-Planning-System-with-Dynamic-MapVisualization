// Left panel with logo + search bar + place list

import useMapStore from '../store/mapStore';
import SearchBar from './SearchBar';

export default function Sidebar({ children }) {
  const destination = useMapStore(
    (s) => s.destination
  );

  return (
    <aside className="fixed top-0 left-0 h-full w-[380px] z-20 glass rounded-r-2xl flex flex-col">
      
      {/* Header */}
      <div className="px-5 pt-5 pb-4 border-b border-brand-border/50">
        <h1
          className="text-2xl font-bold"
          style={{
            background:
              'linear-gradient(135deg, #338dff, #d946ef)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}
        >
          🗺️ TripCraft
        </h1>

        <p className="text-xs text-brand-dim mt-1">
          AI-powered trip planner for India
        </p>
      </div>

      {/* Search */}
      <div className="px-5 pt-4">
        <SearchBar />
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-5 py-4">
        {children}

        {!destination && (
          <div className="text-center text-brand-dim mt-10">
            <p className="text-sm">
              Search for a destination to begin
            </p>

            <p className="text-xs mt-2 text-brand-dim/60">
              Try: Goa, Manali, Jaipur, Rishikesh
            </p>
          </div>
        )}
      </div>
    </aside>
  );
}