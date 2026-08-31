// frontend/src/components/SetupPage.jsx
// Landing page where user enters trip details before going to the map

import { useState } from 'react';
import useTripStore from '../store/tripStore';

const BUDGET_OPTIONS = [
  { value: 'budget', label: '💰 Budget', desc: 'Hostels, buses, street food' },
  { value: 'moderate', label: '🏨 Moderate', desc: 'Mid-range hotels, trains, restaurants' },
  { value: 'luxury', label: '✨ Luxury', desc: 'Premium stays, flights, fine dining' },
];

const POPULAR_ORIGINS = [
  'Bangalore', 'Mumbai', 'Delhi', 'Hyderabad', 'Chennai',
  'Pune', 'Kolkata', 'Ahmedabad', 'Hubli',
];

export default function SetupPage({ onStart }) {
  const setOriginCity = useTripStore((s) => s.setOriginCity);
  const setNumDays = useTripStore((s) => s.setNumDays);
  const setNumPeople = useTripStore((s) => s.setNumPeople);
  const setBudgetPref = useTripStore((s) => s.setBudgetPref);

  const [origin, setOrigin] = useState('');
  const [days, setDays] = useState(3);
  const [people, setPeople] = useState(2);
  const [budget, setBudget] = useState('moderate');

  const canStart = origin.trim().length >= 2;

  const handleStart = () => {
    if (!canStart) return;
    setOriginCity(origin.trim());
    setNumDays(days);
    setNumPeople(people);
    setBudgetPref(budget);
    onStart();
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center overflow-y-auto"
      style={{ background: 'radial-gradient(ellipse at 30% 20%, #1e293b 0%, #0f172a 70%)' }}>

      {/* Floating ambient dots */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(6)].map((_, i) => (
          <div key={i}
            className="absolute rounded-full opacity-20"
            style={{
              width: `${80 + i * 40}px`,
              height: `${80 + i * 40}px`,
              background: i % 2 === 0
                ? 'radial-gradient(circle, #338dff 0%, transparent 70%)'
                : 'radial-gradient(circle, #d946ef 0%, transparent 70%)',
              top: `${10 + i * 14}%`,
              left: `${5 + i * 15}%`,
              animation: `pulse ${3 + i}s ease-in-out infinite alternate`,
            }}
          />
        ))}
      </div>

      <div className="relative z-10 w-full max-w-lg mx-4 py-10">

        {/* Logo */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold mb-2"
            style={{
              background: 'linear-gradient(135deg, #338dff, #d946ef)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}>
            🗺️ TripCraft
          </h1>
          <p className="text-sm text-slate-400">
            AI-powered trip planner for India
          </p>
        </div>

        {/* Card */}
        <div className="glass rounded-2xl p-6 space-y-6">

          {/* Origin City */}
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
              Where are you traveling from?
            </label>
            <input
              type="text"
              value={origin}
              onChange={(e) => setOrigin(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleStart()}
              placeholder="e.g., Bangalore"
              className="w-full px-4 py-3 rounded-xl text-sm
                bg-slate-800/80 border border-slate-700 text-slate-200
                placeholder-slate-500 focus:outline-none focus:border-blue-500/50
                focus:ring-1 focus:ring-blue-500/20 transition-all"
            />
            {/* Quick pick chips */}
            <div className="flex flex-wrap gap-1.5 mt-2">
              {POPULAR_ORIGINS.map((city) => (
                <button key={city}
                  type="button"
                  onClick={() => setOrigin(city)}
                  className={`px-2.5 py-1 rounded-lg text-xs cursor-pointer transition-all ${
                    origin === city
                      ? 'bg-blue-500/20 border border-blue-500/40 text-blue-300'
                      : 'bg-slate-800/60 border border-slate-700/60 text-slate-400 hover:text-slate-200 hover:border-slate-600'
                  }`}
                >
                  {city}
                </button>
              ))}
            </div>
          </div>

          {/* Number of Days */}
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
              How many days?
            </label>
            <div className="flex gap-2">
              {[2, 3, 4, 5, 7, 10].map((d) => (
                <button key={d}
                  type="button"
                  onClick={() => setDays(d)}
                  className={`flex-1 py-2.5 rounded-xl text-sm font-medium cursor-pointer transition-all ${
                    days === d
                      ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/30'
                      : 'bg-slate-800/80 border border-slate-700 text-slate-400 hover:text-white hover:border-slate-500'
                  }`}
                >
                  {d}D
                </button>
              ))}
            </div>
          </div>

          {/* Number of People */}
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
              Number of travelers
            </label>
            <div className="flex items-center gap-3">
              <button type="button"
                onClick={() => setPeople(Math.max(1, people - 1))}
                className="w-10 h-10 rounded-xl bg-slate-800/80 border border-slate-700
                  text-slate-300 text-lg font-bold cursor-pointer
                  hover:bg-slate-700 transition-all flex items-center justify-center">
                −
              </button>
              <div className="flex-1 text-center">
                <span className="text-3xl font-bold text-white">{people}</span>
                <p className="text-xs text-slate-500 mt-0.5">
                  {people === 1 ? 'Solo traveler' : people === 2 ? 'Couple / Duo' : `${people} people`}
                </p>
              </div>
              <button type="button"
                onClick={() => setPeople(Math.min(10, people + 1))}
                className="w-10 h-10 rounded-xl bg-slate-800/80 border border-slate-700
                  text-slate-300 text-lg font-bold cursor-pointer
                  hover:bg-slate-700 transition-all flex items-center justify-center">
                +
              </button>
            </div>
          </div>

          {/* Budget Preference */}
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
              Budget preference
            </label>
            <div className="space-y-2">
              {BUDGET_OPTIONS.map((opt) => (
                <button key={opt.value}
                  type="button"
                  onClick={() => setBudget(opt.value)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left
                    cursor-pointer transition-all ${
                    budget === opt.value
                      ? 'bg-blue-500/15 border-2 border-blue-500/40'
                      : 'bg-slate-800/60 border-2 border-transparent hover:border-slate-600'
                  }`}
                >
                  <span className="text-lg">{opt.label.split(' ')[0]}</span>
                  <div className="flex-1">
                    <p className={`text-sm font-medium ${
                      budget === opt.value ? 'text-blue-300' : 'text-slate-300'
                    }`}>
                      {opt.label.split(' ').slice(1).join(' ')}
                    </p>
                    <p className="text-xs text-slate-500">{opt.desc}</p>
                  </div>
                  {budget === opt.value && (
                    <span className="text-blue-400 text-sm">✓</span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Start Button */}
          <button
            type="button"
            onClick={handleStart}
            disabled={!canStart}
            className={`w-full py-3.5 rounded-xl text-sm font-bold uppercase tracking-wider
              transition-all cursor-pointer ${
              canStart
                ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-xl shadow-blue-500/25 hover:shadow-blue-500/40 hover:from-blue-500 hover:to-indigo-500'
                : 'bg-slate-800 text-slate-600 cursor-not-allowed'
            }`}
          >
            {canStart
              ? '🗺️ Open Map & Choose Destination →'
              : 'Enter your city to continue'}
          </button>

          {/* Summary */}
          {canStart && (
            <p className="text-center text-xs text-slate-500">
              {origin} → ? • {days} days • {people} {people === 1 ? 'person' : 'people'} • {budget}
            </p>
          )}
        </div>

        {/* Footer */}
        <p className="text-center text-xs text-slate-600 mt-6">
          Powered by 7 AI agents • 100% free APIs • No login required
        </p>
      </div>
    </div>
  );
}
