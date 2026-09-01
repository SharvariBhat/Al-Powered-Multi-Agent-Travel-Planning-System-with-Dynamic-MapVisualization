// Sidebar.jsx — Light editorial sidebar from Stitch design
import useMapStore from '../store/mapStore';
import SearchBar from './SearchBar';

export default function Sidebar({ children }) {
  const destination = useMapStore((s) => s.destination);

  return (
    <aside className="fixed top-20 left-0 bottom-0 w-full sm:w-[360px] lg:w-[420px] z-20
      bg-surface-container-lowest/95 backdrop-blur-xl
      shadow-xl flex flex-col transition-all duration-300 max-w-full">

      {/* Search */}
      <div className="px-gutter pt-6 pb-4">
        <SearchBar />
      </div>

      {/* Scrollable content */}
      <div className="flex-1 overflow-y-auto px-gutter pb-6">
        {children}

        {!destination && (
          <div className="py-20 text-center">
            <h1 className="font-epilogue text-display-lg-mobile text-primary mb-4">
              Begin your<br />journey.
            </h1>
            <p className="font-inter text-body-lg text-on-surface-variant max-w-xs mx-auto">
              Select a destination to unlock curated itineraries, boutique stays, and local secrets.
            </p>
          </div>
        )}
      </div>
    </aside>
  );
}