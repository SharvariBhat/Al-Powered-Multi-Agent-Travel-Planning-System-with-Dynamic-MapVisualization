// Header.jsx — Fixed top navigation bar from Stitch design with exact 1:1 match
import { useState, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import useMapStore from '../store/mapStore';
import api from '../services/api';

export default function Header() {
  const destination = useMapStore((s) => s.destination);
  const [weather, setWeather] = useState(null);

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
    `font-inter text-label-md transition-colors ${
      isActive
        ? 'text-primary font-bold'
        : 'text-on-surface-variant hover:text-on-surface'
    }`;

  return (
    <header className="fixed top-0 w-full z-50 bg-surface/80 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.04)] border-b border-outline-variant/20">
      <div className="h-20 w-full px-6 md:px-margin-desktop flex items-center justify-between">
        {/* Logo */}
        <NavLink to="/" className="flex items-center gap-4 group">
          <span className="material-symbols-outlined text-secondary text-[32px] group-hover:rotate-12 transition-transform">
            explore
          </span>
          <span className="font-epilogue text-headline-md text-primary tracking-tight font-bold">
            TripCraft
          </span>
        </NavLink>

        {/* Nav Links — Exact match to Stitch */}
        <nav className="hidden lg:flex items-center gap-10">
          <NavLink to="/" className={navLinkClass} end>
            Discover
          </NavLink>
          <NavLink to="/plan" className={navLinkClass}>
            Plan
          </NavLink>
          <NavLink to="/transport" className={navLinkClass}>
            Transport
          </NavLink>
          <NavLink to="/explore" className={navLinkClass}>
            Explore
          </NavLink>
          <NavLink to="/my-trips" className={navLinkClass}>
            My Trips
          </NavLink>
        </nav>

        {/* Right Section — Weather Pill & Avatar */}
        <div className="flex items-center gap-2 sm:gap-4 lg:gap-6">
          <div className="flex items-center gap-1.5 sm:gap-2 bg-surface-container-low px-2.5 py-1.5 sm:px-4 sm:py-2 rounded-full border border-outline-variant/30">
            <span className="material-symbols-outlined text-on-surface-variant text-[16px] sm:text-[18px]">sunny</span>
            <span className="font-inter text-[10px] sm:text-label-sm text-on-surface-variant font-medium">
              {weather ? `${weather.temperature_c}°C` : '72°F'}
            </span>
          </div>

          <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center cursor-pointer hover:scale-105 transition-transform">
            <span className="material-symbols-outlined text-on-primary text-[18px]">person</span>
          </div>
        </div>
      </div>
    </header>
  );
}
