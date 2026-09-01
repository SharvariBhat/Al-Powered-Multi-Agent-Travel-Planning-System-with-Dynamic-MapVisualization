// RentalPanel.jsx — Stitch light-editorial local vehicle rental panel
import { useState, useEffect } from 'react';
import useTripStore from '../store/tripStore';
import useMapStore from '../store/mapStore';
import api from '../services/api';

const VEHICLE_ICONS = {
  bike: 'two_wheeler',
  car: 'directions_car',
  cab: 'local_taxi',
};

export default function RentalPanel() {
  const [loading, setLoading] = useState(false);
  const [rentals, setRentals] = useState([]);
  const [filter, setFilter] = useState('all');

  const transportOptions = useTripStore((s) => s.transportOptions);
  const destination = useMapStore((s) => s.destination);
  const numDays = useTripStore((s) => s.numDays) || 3;
  const numPeople = useTripStore((s) => s.numPeople) || 2;
  const budgetPref = useTripStore((s) => s.budgetPref) || 'moderate';
  const setRentalOptions = useTripStore((s) => s.setRentalOptions);

  useEffect(() => {
    if (transportOptions.length === 0 || rentals.length > 0) return;
    const fetchRentals = async () => {
      setLoading(true);
      try {
        const res = await api.post('/api/trip/rentals', {
          destination: destination?.place_name?.split(',')[0] || 'destination',
          num_days: numDays,
          num_people: numPeople,
          budget_pref: budgetPref,
        });
        const data = res.data || res;
        setRentals(data);
        setRentalOptions(data);
      } catch (err) {
        console.error('Rentals fetch failed:', err);
      }
      setLoading(false);
    };
    fetchRentals();
  }, [transportOptions]);

  if (transportOptions.length === 0) return null;

  const filtered = filter === 'all' ? rentals : rentals.filter((r) => r.type === filter);

  return (
    <div className="mt-0">
      <span className="font-inter text-label-sm text-on-surface-variant uppercase tracking-widest font-semibold block mb-3">
        Local Vehicle Rentals
      </span>

      {/* Filter Tabs */}
      <div className="flex gap-1.5 mb-3">
        {['all', 'bike', 'car', 'cab'].map((t) => (
          <button
            key={t}
            onClick={() => setFilter(t)}
            className={`px-3 py-1 rounded-full text-xs font-inter font-semibold transition-all capitalize cursor-pointer ${
              filter === t
                ? 'bg-primary text-on-primary shadow-sm'
                : 'bg-surface-container-low text-on-surface-variant hover:text-primary'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Rental Cards */}
      <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
        {filtered.map((r, i) => {
          const icon = VEHICLE_ICONS[r.type] || 'directions_car';
          return (
            <div
              key={i}
              className="p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/30 shadow-sm hover:border-outline-variant transition-all"
            >
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-secondary text-[20px]">{icon}</span>
                  <p className="font-inter text-xs font-bold text-primary">{r.name}</p>
                </div>
                <span className="font-inter text-xs font-bold text-secondary">
                  ₹{r.pricePerDay}/day
                </span>
              </div>

              <div className="flex flex-wrap gap-2 mt-2 text-[11px] text-on-surface-variant font-medium">
                <span>⛽ {r.fuelType}</span>
                <span>• {r.mileage}</span>
                <span>• Dep: ₹{r.deposit}</span>
              </div>

              <div className="mt-2.5 pt-2 border-t border-outline-variant/20 flex items-center justify-between">
                <span className="font-inter text-[11px] text-on-surface-variant">
                  {numDays} days total:
                </span>
                <span className="font-inter text-xs font-bold text-primary">
                  ₹{r.pricePerDay * numDays}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
