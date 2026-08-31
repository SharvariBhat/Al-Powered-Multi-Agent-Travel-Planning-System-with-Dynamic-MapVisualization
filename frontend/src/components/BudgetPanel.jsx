// BudgetPanel.jsx — Stitch light-editorial budget calculation panel
import { useState, useEffect } from 'react';
import useTripStore from '../store/tripStore';
import useMapStore from '../store/mapStore';
import api from '../services/api';

const CATEGORY_META = {
  stay: { icon: 'bed', color: '#ae2f34', label: 'Stays & Hotels' },
  transport: { icon: 'flight', color: '#091426', label: 'Transit' },
  rental: { icon: 'directions_car', color: '#545f73', label: 'Local Rentals' },
  food: { icon: 'restaurant', color: '#c88000', label: 'Food & Dining' },
  activities: { icon: 'sailing', color: '#6d0010', label: 'Experiences' },
  miscellaneous: { icon: 'shopping_bag', color: '#75777d', label: 'Miscellaneous' },
};

export default function BudgetPanel() {
  const [budget, setBudget] = useState(null);
  const [loading, setLoading] = useState(false);
  const rentalOptions = useTripStore((s) => s.rentalOptions);
  const selectedStay = useTripStore((s) => s.selectedStay);
  const selectedPlaces = useTripStore((s) => s.selectedPlaces);
  const transportOptions = useTripStore((s) => s.transportOptions);
  const numDays = useTripStore((s) => s.numDays) || 3;
  const numPeople = useTripStore((s) => s.numPeople) || 2;
  const budgetPref = useTripStore((s) => s.budgetPref) || 'moderate';
  const destination = useMapStore((s) => s.destination);
  const setBudgetBreakdown = useTripStore((s) => s.setBudgetBreakdown);

  useEffect(() => {
    if (rentalOptions.length === 0 || budget) return;
    const fetchBudget = async () => {
      setLoading(true);
      try {
        const firstTransport = transportOptions[0] || {};
        const firstRental = rentalOptions[0] || {};
        const res = await api.post('/api/trip/budget', {
          destination: destination?.place_name?.split(',')[0] || 'destination',
          num_days: numDays,
          num_people: numPeople,
          budget_pref: budgetPref,
          stay: selectedStay
            ? { name: selectedStay.name, pricePerNight: selectedStay.pricePerNight || 2000 }
            : { name: 'Hotel', pricePerNight: 2000 },
          transport: {
            mode: firstTransport.mode || 'train',
            price_range: firstTransport.price_range || '₹500-1000',
          },
          rental: {
            name: firstRental.name || 'None',
            pricePerDay: firstRental.pricePerDay || 0,
          },
          places: selectedPlaces.map((p) => p.name),
        });
        const data = res.data || res;
        setBudget(data);
        setBudgetBreakdown(data);
      } catch (err) {
        console.error('Budget calculation failed:', err);
      }
      setLoading(false);
    };
    fetchBudget();
  }, [rentalOptions]);

  if (rentalOptions.length === 0) return null;

  return (
    <div className="mt-6">
      <span className="font-inter text-label-sm text-on-surface-variant uppercase tracking-widest font-semibold block mb-3">
        Estimated Budget
      </span>

      {budget && (
        <div className="space-y-4">
          {/* Total Cost Card */}
          <div className="p-6 rounded-3xl bg-primary text-on-primary text-center shadow-lg">
            <p className="font-inter text-label-sm text-on-primary/70 uppercase tracking-wider mb-1">
              Estimated Grand Total
            </p>
            <p className="font-epilogue text-display-lg-mobile text-white font-bold leading-none">
              ₹{budget.grandTotal?.toLocaleString('en-IN')}
            </p>
            <p className="font-inter text-xs text-secondary-fixed-dim font-medium mt-2">
              ₹{budget.perPerson?.toLocaleString('en-IN')} per person ({numPeople} people • {numDays} days)
            </p>
          </div>

          {/* Category Progress Bars */}
          <div className="space-y-3 bg-surface-container-lowest p-4 rounded-2xl border border-outline-variant/30">
            {['stay', 'transport', 'rental', 'food', 'activities', 'miscellaneous'].map((key) => {
              const item = budget[key];
              if (!item) return null;
              const meta = CATEGORY_META[key] || CATEGORY_META.miscellaneous;
              const total = item.total || 0;
              const percentage = budget.grandTotal
                ? Math.round((total / budget.grandTotal) * 100)
                : 0;

              return (
                <div key={key} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5 font-medium text-primary">
                      <span className="material-symbols-outlined text-[15px]">{meta.icon}</span>
                      <span>{meta.label}</span>
                    </div>
                    <span className="font-bold text-primary">
                      ₹{total.toLocaleString('en-IN')} ({percentage}%)
                    </span>
                  </div>

                  <div className="w-full h-1.5 bg-surface-container-high rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${percentage}%`,
                        backgroundColor: meta.color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
