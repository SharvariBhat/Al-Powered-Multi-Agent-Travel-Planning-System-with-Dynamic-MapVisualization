// Header.jsx — Fixed top navigation bar from Stitch design with React Router navigation
import { useState, useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import useMapStore from '../store/mapStore';
import api from '../services/api';

export default function Header() {
  const destination = useMapStore((s) => s.destination);
  const [weather, setWeather] = useState(null);
  const location = useLocation();

  useEffect(() => {
    if (!destination) {
      setWeather(null);
      return;
    }
    const cityName = destination.place_name?.split(',')[0] || '';
    api.get('/api/media/weather', { params: { city: cityName } })
      .then((res) => setWeather(res))
      .catch(() => setWeather(null));
  }, [destination]);

  const navLinkClass = ({ isActive }) =>
    `font-inter text-label-md uppercase tracking-widest transition-colors ${
      isActive
        ? 'text-primary font-bold border-b-2 border-primary pb-1'
        : 'text-on-surface-variant hover:text-on-surface'
    }`;

  return (
    <header className="fixed top-0 w-full z-50 bg-surface/90 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.04)] border-b border-outline-variant/20">
      <div className="h-20 w-full px-6 md:px-margin-desktop flex items-center justify-between">
        {/* Logo */}
        <NavLink to="/" className="flex items-center gap-3 group">
          <span className="material-symbols-outlined text-secondary text-[32px] group-hover:rotate-12 transition-transform">
            explore
          </span>
          <span className="font-epilogue text-headline-md text-primary tracking-tight font-bold">
            TripCraft
          </span>
        </NavLink>

        {/* Nav Links */}
        <nav className="hidden md:flex items-center gap-10">
          <NavLink to="/" className={navLinkClass} end>
            Discover
          </NavLink>
          <NavLink to="/plan" className={navLinkClass}>
            Plan
          </NavLink>
          <NavLink to="/explore" className={navLinkClass}>
            Explore
          </NavLink>
          <NavLink to="/my-trips" className={navLinkClass}>
            My Trips
          </NavLink>
        </nav>

        {/* Right Section */}
        <div className="flex items-center gap-4">
          {/* Weather Badge */}
          {weather && (
            <div className="hidden sm:flex items-center gap-2 bg-surface-container-low px-4 py-2 rounded-full border border-outline-variant/30">
              <span className="material-symbols-outlined text-on-surface-variant text-[18px]">sunny</span>
              <span className="font-inter text-label-sm text-on-surface-variant font-medium">
                {destination?.place_name?.split(',')[0]}: {weather.temperature_c}°C
              </span>
            </div>
          )}

          {/* Plan CTA button on non-plan pages */}
          {location.pathname !== '/plan' && (
            <NavLink
              to="/plan"
              className="hidden sm:flex items-center gap-2 bg-secondary text-on-secondary px-5 py-2 rounded-full font-inter text-label-sm uppercase tracking-wider font-semibold shadow-md hover:bg-secondary-container hover:text-on-secondary-container transition-all"
            >
              <span className="material-symbols-outlined text-[16px]">map</span>
              <span>Open Planner</span>
            </NavLink>
          )}

          {/* User Avatar */}
          <div className="w-9 h-9 rounded-full bg-primary flex items-center justify-center cursor-pointer hover:scale-105 transition-transform shadow-sm">
            <span className="material-symbols-outlined text-on-primary text-[18px]">person</span>
          </div>
        </div>
      </div>
    </header>
  );
}
