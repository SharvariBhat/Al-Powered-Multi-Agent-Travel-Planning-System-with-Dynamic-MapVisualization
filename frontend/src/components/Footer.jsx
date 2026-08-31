// Footer.jsx — Stitch editorial footer
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="w-full bg-surface-container-low py-16 px-6 md:px-margin-desktop border-t border-outline-variant/30">
      <div className="max-w-container-max mx-auto flex flex-col md:flex-row justify-between gap-12">
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-secondary text-[28px]">explore</span>
            <span className="font-epilogue text-headline-md text-primary font-bold">TripCraft</span>
          </div>
          <p className="max-w-xs font-inter text-body-md text-on-surface-variant">
            Curating your world, one journey at a time. The modern editorial AI travel planning experience for India.
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-12 md:gap-16">
          <div>
            <h4 className="font-inter text-label-md text-primary mb-6 uppercase tracking-widest font-semibold">
              Explore
            </h4>
            <ul className="space-y-4">
              <li>
                <Link to="/explore" className="font-inter text-body-md text-on-surface-variant hover:text-secondary transition-colors">
                  Destinations
                </Link>
              </li>
              <li>
                <Link to="/plan" className="font-inter text-body-md text-on-surface-variant hover:text-secondary transition-colors">
                  Interactive Planner
                </Link>
              </li>
              <li>
                <Link to="/my-trips" className="font-inter text-body-md text-on-surface-variant hover:text-secondary transition-colors">
                  My Trips & Itineraries
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-inter text-label-md text-primary mb-6 uppercase tracking-widest font-semibold">
              Platform
            </h4>
            <ul className="space-y-4">
              <li>
                <a href="#agents" className="font-inter text-body-md text-on-surface-variant hover:text-secondary transition-colors">
                  7 AI Agents
                </a>
              </li>
              <li>
                <a href="#budget" className="font-inter text-body-md text-on-surface-variant hover:text-secondary transition-colors">
                  Cost Transparency
                </a>
              </li>
              <li>
                <a href="#features" className="font-inter text-body-md text-on-surface-variant hover:text-secondary transition-colors">
                  Dynamic Maps
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-inter text-label-md text-primary mb-6 uppercase tracking-widest font-semibold">
              Connect
            </h4>
            <div className="flex gap-4">
              <span className="material-symbols-outlined text-on-surface-variant hover:text-secondary cursor-pointer transition-colors">
                public
              </span>
              <span className="material-symbols-outlined text-on-surface-variant hover:text-secondary cursor-pointer transition-colors">
                travel_explore
              </span>
              <span className="material-symbols-outlined text-on-surface-variant hover:text-secondary cursor-pointer transition-colors">
                share
              </span>
            </div>
            <p className="font-inter text-label-sm text-on-surface-variant mt-4">
              Powered by OpenStreetMap, OSRM & Open-Meteo.
            </p>
          </div>
        </div>
      </div>

      <div className="mt-16 pt-8 border-t border-outline-variant/30 text-center font-inter text-label-sm text-on-surface-variant">
        © 2026 TripCraft AI. All paths curated. 100% Free & Open Services.
      </div>
    </footer>
  );
}
