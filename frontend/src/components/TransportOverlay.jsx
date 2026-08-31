// frontend/src/components/TransportOverlay.jsx
// Full-screen overlay for the "How to Get There" feature
// Shown as an independent panel, not crammed in the sidebar

import { useState, useEffect } from 'react';
import useTripStore from '../store/tripStore';
import useMapStore from '../store/mapStore';
import api from '../services/api';

const MODE_STYLES = {
  flight: { emoji: '✈️', gradient: 'from-sky-500/20 to-sky-600/10', border: 'border-sky-500/30', text: 'text-sky-300', glow: 'shadow-sky-500/10' },
  train: { emoji: '🚂', gradient: 'from-orange-500/20 to-amber-600/10', border: 'border-orange-500/30', text: 'text-orange-300', glow: 'shadow-orange-500/10' },
  bus: { emoji: '🚌', gradient: 'from-emerald-500/20 to-green-600/10', border: 'border-emerald-500/30', text: 'text-emerald-300', glow: 'shadow-emerald-500/10' },
  car: { emoji: '🚗', gradient: 'from-blue-500/20 to-indigo-600/10', border: 'border-blue-500/30', text: 'text-blue-300', glow: 'shadow-blue-500/10' },
  cab: { emoji: '🚕', gradient: 'from-yellow-500/20 to-amber-600/10', border: 'border-yellow-500/30', text: 'text-yellow-300', glow: 'shadow-yellow-500/10' },
};

export default function TransportOverlay({ onClose }) {
  const [loading, setLoading] = useState(false);
  const [transportData, setTransportData] = useState(null);
  const [customOrigin, setCustomOrigin] = useState('');

  const destination = useMapStore((s) => s.destination);
  const originCity = useTripStore((s) => s.originCity);
  const setOriginCity = useTripStore((s) => s.setOriginCity);
  const setTransportOptions = useTripStore((s) => s.setTransportOptions);

  const destName = destination?.place_name?.split(',')[0] || 'Destination';
  const activeOrigin = customOrigin.trim() || originCity;

  // Auto-fetch when overlay opens
  useEffect(() => {
    if (originCity && !transportData && !loading) {
      fetchTransport(originCity);
    }
  }, []);

  async function fetchTransport(origin) {
    if (!origin || origin.length < 2) return;
    setLoading(true);
    try {
      const destCenter = destination?.center;
      const res = await api.post('/api/trip/transport', {
        origin,
        dest_lat: destCenter?.[1] || 15.49,
        dest_lng: destCenter?.[0] || 73.83,
        destination_name: destName,
      });
      const data = res.data || res;
      setTransportData(data);
      setOriginCity(origin);
      setTransportOptions(data.options || []);
    } catch (err) {
      console.error('Transport search failed:', err);
      alert('Could not find transport options. Try again.');
    }
    setLoading(false);
  }

  const handleSearch = () => {
    if (activeOrigin.length >= 2) fetchTransport(activeOrigin);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)' }}>

      <div className="relative w-full max-w-3xl mx-4 max-h-[90vh] overflow-y-auto
        bg-slate-900/95 border border-slate-700/50 rounded-2xl shadow-2xl">

        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 w-9 h-9 flex items-center justify-center
            rounded-xl bg-slate-800 border border-slate-700 text-slate-400
            hover:text-white hover:border-slate-500 transition-all cursor-pointer z-10"
        >
          ✕
        </button>

        {/* Header */}
        <div className="p-6 pb-4 border-b border-slate-700/50">
          <h2 className="text-xl font-bold text-white mb-1">🚀 How to Get There</h2>
          <p className="text-sm text-slate-400">Smart transport recommendations powered by AI</p>
        </div>

        {/* Route visual */}
        <div className="px-6 py-4">
          <div className="flex items-center gap-3 p-4 rounded-xl
            bg-gradient-to-r from-blue-500/10 to-purple-500/10
            border border-blue-500/20">

            {/* Origin */}
            <div className="flex-1">
              <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">From</p>
              <input
                type="text"
                value={customOrigin || originCity}
                onChange={(e) => setCustomOrigin(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                placeholder="Your city"
                className="w-full bg-transparent text-lg font-semibold text-blue-300
                  placeholder-slate-600 focus:outline-none border-b border-transparent
                  focus:border-blue-500/30 transition-all pb-1"
              />
            </div>

            {/* Arrow with distance */}
            <div className="flex flex-col items-center px-4">
              {transportData ? (
                <>
                  <span className="text-xs text-slate-500 mb-1">{transportData.distance_km} km</span>
                  <div className="w-20 h-px bg-gradient-to-r from-blue-500 to-purple-500 relative">
                    <span className="absolute -right-1 -top-1 text-purple-400">→</span>
                  </div>
                  <span className="text-xs text-slate-600 mt-1 capitalize">{transportData.distance_category}</span>
                </>
              ) : (
                <div className="w-20 h-px bg-slate-700 relative">
                  <span className="absolute -right-1 -top-1 text-slate-500">→</span>
                </div>
              )}
            </div>

            {/* Destination */}
            <div className="flex-1 text-right">
              <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">To</p>
              <p className="text-lg font-semibold text-purple-300">{destName}</p>
            </div>
          </div>

          {/* Search button */}
          {!transportData && (
            <button
              type="button"
              onClick={handleSearch}
              disabled={loading || activeOrigin.length < 2}
              className="mt-4 w-full py-3 rounded-xl text-sm font-semibold
                bg-gradient-to-r from-blue-600 to-indigo-600 text-white
                hover:from-blue-500 hover:to-indigo-500 shadow-lg shadow-blue-500/20
                transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? '⏳ Finding best options...' : '🔍 Find Transport Options'}
            </button>
          )}
        </div>

        {/* Loading state */}
        {loading && (
          <div className="px-6 py-8 text-center">
            <div className="inline-block w-10 h-10 border-3 border-blue-500/30 border-t-blue-500
              rounded-full animate-spin mb-3" />
            <p className="text-sm text-slate-400 animate-pulse">
              Analyzing {transportData?.distance_km || '...'} km route from {activeOrigin} to {destName}...
            </p>
          </div>
        )}

        {/* Transport cards */}
        {transportData && !loading && (
          <div className="px-6 pb-6">
            {/* Entry point badge */}
            {transportData.recommended_entry_point && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg
                bg-amber-500/10 border border-amber-500/20 mb-4">
                <span>🏁</span>
                <span className="text-xs text-amber-300">
                  Nearest entry point: <b>{transportData.recommended_entry_point}</b>
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {transportData.options?.map((opt, i) => {
                const style = MODE_STYLES[opt.mode] || MODE_STYLES.bus;
                return (
                  <div key={i}
                    className={`p-4 rounded-xl bg-gradient-to-br ${style.gradient}
                      border ${style.border} shadow-lg ${style.glow}
                      hover:scale-[1.02] transition-all`}>

                    {/* Mode header */}
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2.5">
                        <span className="text-2xl">{style.emoji}</span>
                        <div>
                          <p className={`text-sm font-bold ${style.text}`}>{opt.name}</p>
                          <p className="text-xs text-slate-500 capitalize">{opt.mode}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold text-white">{opt.duration}</p>
                      </div>
                    </div>

                    {/* Details */}
                    <div className="space-y-1.5 pl-9">
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-500">💵 Price:</span>
                        <span className="text-xs font-medium text-slate-300">{opt.price_range}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-500">🕐 Frequency:</span>
                        <span className="text-xs text-slate-300">{opt.frequency}</span>
                      </div>
                      {opt.booking_platform && (
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-slate-500">📱 Book on:</span>
                          <span className="text-xs text-blue-300">{opt.booking_platform}</span>
                        </div>
                      )}
                    </div>

                    {/* Tip */}
                    {opt.tip && (
                      <div className="mt-3 px-2.5 py-1.5 rounded-lg bg-amber-500/10
                        border border-amber-500/15">
                        <p className="text-xs text-amber-300/80">💡 {opt.tip}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Change origin button */}
            <button
              type="button"
              onClick={() => {
                setTransportData(null);
                setCustomOrigin('');
              }}
              className="mt-4 w-full py-2 rounded-lg text-xs font-medium
                bg-slate-800/60 border border-slate-700/50 text-slate-400
                hover:text-white hover:border-slate-500 transition-all cursor-pointer"
            >
              🔄 Search from different city
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
