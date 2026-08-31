// ItineraryPanel.jsx — Stitch vertical timeline stepper for day-wise itinerary in sidebar
import { useState } from 'react';
import useTripStore from '../store/tripStore';

const CATEGORY_ICONS = {
  beach: 'water',
  fort: 'castle',
  temple: 'temple_buddhist',
  waterfall: 'waterfall_chart',
  market: 'shopping_bag',
  food: 'restaurant',
  nightlife: 'nightlife',
  nature: 'forest',
  cafe: 'local_cafe',
  museum: 'museum',
  park: 'park',
  attraction: 'pin_drop',
};

export default function ItineraryPanel() {
  const itinerary = useTripStore((s) => s.itinerary);
  const [expandedDay, setExpandedDay] = useState(1);

  if (!itinerary || itinerary.length === 0) return null;

  return (
    <div className="mt-6">
      <span className="font-inter text-label-sm text-on-surface-variant uppercase tracking-widest font-semibold block mb-3">
        Day-wise Itinerary
      </span>

      <div className="space-y-3">
        {itinerary.map((day) => (
          <div
            key={day.day}
            className="rounded-2xl border border-outline-variant/30 overflow-hidden bg-surface-container-lowest shadow-sm"
          >
            {/* Day Header */}
            <button
              onClick={() => setExpandedDay(expandedDay === day.day ? null : day.day)}
              className="w-full flex items-center justify-between px-4 py-3.5
                bg-surface-container-low hover:bg-surface-container transition-colors cursor-pointer text-left"
            >
              <div className="flex items-center gap-3">
                <span className="w-8 h-8 rounded-full bg-primary text-on-primary
                  flex items-center justify-center font-inter text-xs font-bold shadow-sm">
                  D{day.day}
                </span>
                <div>
                  <p className="font-epilogue text-headline-md text-primary font-bold text-sm leading-tight">
                    {day.title}
                  </p>
                  <p className="font-inter text-label-sm text-on-surface-variant">
                    {day.stops?.length || 0} curated stops
                  </p>
                </div>
              </div>
              <span className="material-symbols-outlined text-on-surface-variant text-[18px]">
                {expandedDay === day.day ? 'expand_less' : 'expand_more'}
              </span>
            </button>

            {/* Stops */}
            {expandedDay === day.day && (
              <div className="px-4 py-4 space-y-4 bg-surface-container-lowest">
                {day.stops?.map((stop, i) => (
                  <div key={i} className="flex gap-3 relative">
                    {/* Timeline icon + connecting line */}
                    <div className="flex flex-col items-center">
                      <div className="w-7 h-7 rounded-full bg-surface-container-high flex items-center justify-center text-primary">
                        <span className="material-symbols-outlined text-[14px]">
                          {CATEGORY_ICONS[stop.category] || 'location_on'}
                        </span>
                      </div>
                      {i < day.stops.length - 1 && (
                        <div className="w-0.5 flex-1 bg-outline-variant/40 my-1" />
                      )}
                    </div>

                    {/* Stop Details */}
                    <div className="flex-1 pb-2">
                      <div className="flex items-center justify-between">
                        <p className="font-inter text-[13px] font-semibold text-primary">
                          {stop.name}
                        </p>
                        <span className="font-inter text-label-sm text-secondary font-semibold">
                          {stop.time}
                        </span>
                      </div>
                      <p className="font-inter text-label-sm text-on-surface-variant mt-0.5 leading-relaxed">
                        {stop.activity}
                      </p>
                      <div className="flex items-center gap-3 mt-1.5 text-xs text-on-surface-variant">
                        <span>⏱️ {stop.duration}</span>
                        {stop.tip && (
                          <span className="text-amber-700 bg-amber-50 px-2 py-0.5 rounded text-[11px] font-medium">
                            💡 {stop.tip}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
