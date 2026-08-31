// MyTripsPage.jsx — Full-fidelity Itinerary & My Trips page from Stitch design (screen f01a27a38d00488cacdec1aa7fbb4f04)
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import useTripStore from '../store/tripStore';
import useMapStore from '../store/mapStore';
import api from '../services/api';
import Footer from '../components/Footer';

let socket = null;

export default function MyTripsPage() {
  const [pipelineRunning, setPipelineRunning] = useState(false);
  const [activeStep, setActiveStep] = useState(0);
  const [stepsDone, setStepsDone] = useState([]);
  const navigate = useNavigate();

  const itinerary = useTripStore((s) => s.itinerary);
  const setItinerary = useTripStore((s) => s.setItinerary);
  const destination = useMapStore((s) => s.destination);
  const selectedPlaces = useTripStore((s) => s.selectedPlaces);
  const selectedStay = useTripStore((s) => s.selectedStay);
  const recommendedStays = useTripStore((s) => s.recommendedStays) || [];
  const budgetBreakdown = useTripStore((s) => s.budgetBreakdown);
  const numDays = useTripStore((s) => s.numDays) || 3;
  const numPeople = useTripStore((s) => s.numPeople) || 2;
  const setRoute = useTripStore((s) => s.setRoute);
  const setRecommendedStays = useTripStore((s) => s.setRecommendedStays);
  const setSelectedStay = useTripStore((s) => s.setSelectedStay);
  const setNearbyPois = useTripStore((s) => s.setNearbyPois);
  const setTransportOptions = useTripStore((s) => s.setTransportOptions);
  const setRentalOptions = useTripStore((s) => s.setRentalOptions);
  const setBudgetBreakdown = useTripStore((s) => s.setBudgetBreakdown);

  // Setup Socket.IO listener for live agent progress
  useEffect(() => {
    socket = io('http://localhost:8000', { transports: ['websocket'] });

    socket.on('agentUpdate', ({ agent, status, data }) => {
      if (status === 'completed' && data) {
        setStepsDone((prev) => [...new Set([...prev, agent])]);
        if (agent === 'route_planner') setRoute(data);
        if (agent === 'stay_recommender') {
          setRecommendedStays(data.stays);
          setSelectedStay(data.selectedStay);
        }
        if (agent === 'poi_explorer') setNearbyPois(data);
        if (agent === 'itinerary_builder') setItinerary(data);
        if (agent === 'travel_route') setTransportOptions(data.options || []);
        if (agent === 'rental') setRentalOptions(data);
        if (agent === 'budget') setBudgetBreakdown(data);
      }
    });

    socket.on('pipelineComplete', () => {
      setPipelineRunning(false);
    });

    return () => {
      if (socket) socket.disconnect();
    };
  }, []);

  const handleAutoPlan = () => {
    if (selectedPlaces.length < 2) {
      alert('Please pick at least 2 places in the Planner or Explore page first!');
      navigate('/plan');
      return;
    }
    setPipelineRunning(true);
    setStepsDone([]);
    setActiveStep(1);

    socket.emit('planTrip', {
      places: selectedPlaces,
      origin: 'Bangalore',
      num_days: numDays,
      num_people: numPeople,
      budget_pref: 'moderate',
      destination: destination?.place_name?.split(',')[0] || 'Goa',
    });
  };

  const activeStay = selectedStay || (recommendedStays.length > 0 ? recommendedStays[0] : null);

  return (
    <div className="w-full bg-surface pt-20">
      {/* Page Header */}
      <div className="bg-surface-container-low px-6 md:px-margin-desktop py-10 border-b border-outline-variant/30">
        <div className="max-w-container-max mx-auto flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div>
            <span className="font-inter text-label-sm text-secondary uppercase tracking-widest font-semibold block mb-1">
              Curated Daily Timeline
            </span>
            <h1 className="font-epilogue text-headline-xl text-primary font-bold">
              Your Trip, Day by Day
            </h1>
            <p className="font-inter text-body-md text-on-surface-variant mt-1">
              {destination ? destination.place_name.split(',')[0] : 'Goa, India'} • {numDays} Days • {numPeople} Travelers
            </p>
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => navigate('/plan')}
              className="bg-surface border border-outline-variant/40 text-primary font-inter text-label-sm font-semibold px-5 py-2.5 rounded-full hover:bg-surface-container-low transition-all cursor-pointer inline-flex items-center gap-2"
            >
              <span className="material-symbols-outlined text-[16px]">map</span>
              <span>Edit on Map</span>
            </button>

            <button
              onClick={handleAutoPlan}
              disabled={pipelineRunning}
              className="bg-secondary text-on-secondary font-inter text-label-sm font-semibold px-6 py-2.5 rounded-full shadow-md hover:bg-secondary-container hover:text-on-secondary-container transition-all cursor-pointer inline-flex items-center gap-2 disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-[18px]">auto_awesome</span>
              <span>{pipelineRunning ? 'Optimizing...' : 'Auto-Plan Entire Trip'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Layout */}
      <div className="max-w-container-max mx-auto px-6 md:px-margin-desktop py-12">
        <div className="flex flex-col lg:flex-row gap-12 items-start">
          {/* Left Column: Day-by-Day Timeline */}
          <div className="w-full lg:w-3/5 space-y-12">
            {(!itinerary || itinerary.length === 0) ? (
              <div className="bg-surface-container-lowest p-10 rounded-3xl border border-outline-variant/30 text-center shadow-sm">
                <span className="material-symbols-outlined text-secondary text-[48px] mb-4">
                  view_timeline
                </span>
                <h3 className="font-epilogue text-headline-md text-primary font-bold mb-2">
                  No Itinerary Generated Yet
                </h3>
                <p className="font-inter text-body-md text-on-surface-variant max-w-md mx-auto mb-6">
                  Select your favorite places in the Planner and click "Generate Day-wise Itinerary" or "Auto-Plan" to craft your day-by-day plan.
                </p>
                <button
                  onClick={() => navigate('/plan')}
                  className="bg-primary text-on-primary font-inter text-label-md font-semibold px-8 py-3.5 rounded-full shadow-md hover:bg-inverse-surface transition-all cursor-pointer"
                >
                  Open Map Planner
                </button>
              </div>
            ) : (
              itinerary.map((day) => (
                <div key={day.day} className="relative group">
                  {/* Day Header Pill */}
                  <div className="flex items-center gap-4 mb-6 sticky top-24 bg-surface/95 backdrop-blur-md py-3 z-10">
                    <div className="w-9 h-9 rounded-full bg-primary text-on-primary flex items-center justify-center font-inter text-label-md font-bold shadow-md shrink-0">
                      {day.day}
                    </div>
                    <h2 className="font-epilogue text-headline-md text-primary font-bold">
                      {day.title || `Day ${day.day}`}
                    </h2>
                    <span className="font-inter text-label-sm text-on-surface-variant uppercase tracking-widest ml-auto font-semibold">
                      Day {day.day} of {numDays}
                    </span>
                  </div>

                  {/* Sequential Stops */}
                  <div className="pl-12 space-y-6 relative before:absolute before:left-4 before:top-2 before:bottom-2 before:w-0.5 before:bg-outline-variant/40">
                    {day.stops?.map((stop, idx) => (
                      <div
                        key={idx}
                        className="bg-surface-container-lowest rounded-2xl p-6 border border-outline-variant/30 hover:shadow-md transition-all duration-300 relative group/stop"
                      >
                        <div className="flex justify-between items-start mb-2">
                          <div className="flex items-center gap-3">
                            <span className="font-inter text-label-sm font-bold text-secondary bg-secondary/10 px-2.5 py-1 rounded-full">
                              {stop.time || '10:00 AM'}
                            </span>
                            <h4 className="font-epilogue text-headline-md text-primary font-bold">
                              {stop.name}
                            </h4>
                          </div>
                          <span className="font-inter text-label-sm text-on-surface-variant uppercase tracking-wider">
                            ⏱️ {stop.duration || '1.5 hrs'}
                          </span>
                        </div>

                        <p className="font-inter text-body-md text-on-surface-variant mt-2 leading-relaxed">
                          {stop.activity || 'Explore and take in the local culture.'}
                        </p>

                        {stop.tip && (
                          <div className="mt-3 flex items-center gap-2 text-xs text-amber-700 bg-amber-50 px-3 py-1.5 rounded-lg border border-amber-200/60 font-medium">
                            <span>💡 Tip:</span>
                            <span>{stop.tip}</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Right Column: Hotel & Budget Widgets */}
          <div className="w-full lg:w-2/5 space-y-8 sticky top-28">
            {/* Stay Summary Card */}
            {activeStay && (
              <div className="bg-surface-container-lowest rounded-3xl p-6 border border-outline-variant/30 shadow-md">
                <span className="font-inter text-label-sm text-secondary uppercase tracking-widest font-semibold block mb-2">
                  Accommodation
                </span>
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-epilogue text-headline-md text-primary font-bold">
                      {activeStay.name}
                    </h3>
                    <p className="font-inter text-label-sm text-on-surface-variant mt-0.5">
                      Centrality Score: {activeStay.centralityScore || 85}/100
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="font-epilogue text-headline-md text-primary font-bold">
                      ₹{Number(activeStay.price_per_night_inr || activeStay.pricePerNight || 3500).toLocaleString('en-IN')}
                    </span>
                    <span className="font-inter text-[11px] text-on-surface-variant block">/night</span>
                  </div>
                </div>
              </div>
            )}

            {/* Estimated Budget Card */}
            <div className="bg-surface-container-lowest rounded-3xl p-8 border border-outline-variant/30 shadow-md">
              <span className="font-inter text-label-sm text-on-surface-variant uppercase tracking-widest font-semibold block mb-2">
                Estimated Trip Budget
              </span>
              <div className="text-display-lg text-primary font-bold leading-none mb-6">
                ₹{budgetBreakdown ? Number(budgetBreakdown.grandTotal).toLocaleString('en-IN') : '28,500'}
                <span className="font-inter text-body-md text-on-surface-variant ml-2 font-normal">
                  / total
                </span>
              </div>

              <div className="space-y-4 pt-2 border-t border-outline-variant/30">
                <div>
                  <div className="flex justify-between font-inter text-label-sm text-on-surface mb-1">
                    <span>Stay & Accommodation</span>
                    <span className="font-semibold">45%</span>
                  </div>
                  <div className="w-full h-2 bg-surface-container-high rounded-full overflow-hidden">
                    <div className="h-full bg-primary w-[45%] rounded-full" />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between font-inter text-label-sm text-on-surface mb-1">
                    <span>Food & Dining</span>
                    <span className="font-semibold">30%</span>
                  </div>
                  <div className="w-full h-2 bg-surface-container-high rounded-full overflow-hidden">
                    <div className="h-full bg-secondary w-[30%] rounded-full" />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between font-inter text-label-sm text-on-surface mb-1">
                    <span>Local Transport & Rentals</span>
                    <span className="font-semibold">15%</span>
                  </div>
                  <div className="w-full h-2 bg-surface-container-high rounded-full overflow-hidden">
                    <div className="h-full bg-tertiary-fixed-dim w-[15%] rounded-full" />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between font-inter text-label-sm text-on-surface mb-1">
                    <span>Activities & Experiences</span>
                    <span className="font-semibold">10%</span>
                  </div>
                  <div className="w-full h-2 bg-surface-container-high rounded-full overflow-hidden">
                    <div className="h-full bg-surface-tint w-[10%] rounded-full" />
                  </div>
                </div>
              </div>

              <div className="mt-8 pt-6 border-t border-outline-variant/30 flex justify-between items-center">
                <span className="font-inter text-label-sm text-on-surface-variant">
                  {numPeople} Travelers • {numDays} Days
                </span>
                <button
                  onClick={() => navigate('/plan')}
                  className="font-inter text-label-sm text-secondary font-semibold hover:underline cursor-pointer"
                >
                  Adjust in Planner →
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Loading Overlay when Auto-Planning */}
      {pipelineRunning && (
        <div className="fixed inset-0 bg-surface/95 backdrop-blur-xl z-50 flex flex-col items-center justify-center px-8">
          <div className="w-20 h-20 mb-8 relative">
            <span className="material-symbols-outlined text-secondary text-[64px] animate-spin">
              progress_activity
            </span>
          </div>
          <h3 className="font-epilogue text-headline-lg text-primary font-bold mb-4 text-center">
            Crafting your perfect journey...
          </h3>
          <p className="font-inter text-body-md text-on-surface-variant mb-8 text-center max-w-sm">
            Seven AI agents are calculating routes, scoring hotels, and estimating budgets in real time.
          </p>

          <div className="space-y-3 w-full max-w-xs">
            {[
              { id: 'route_planner', label: 'Optimizing Route with OSRM' },
              { id: 'stay_recommender', label: 'Scoring Accommodations' },
              { id: 'poi_explorer', label: 'Discovering Nearby Attractions' },
              { id: 'itinerary_builder', label: 'Generating Day-wise Schedule' },
              { id: 'travel_route', label: 'Checking Inter-city Transit' },
              { id: 'rental', label: 'Pricing Scooter & Car Rentals' },
              { id: 'budget', label: 'Finalizing Budget Calculation' },
            ].map((step, idx) => {
              const isDone = stepsDone.includes(step.id);
              return (
                <div
                  key={step.id}
                  className={`flex items-center gap-3 p-2.5 rounded-xl border transition-all ${
                    isDone
                      ? 'bg-secondary/10 border-secondary/30 text-secondary'
                      : 'bg-surface-container-low border-outline-variant/30 text-on-surface-variant'
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px]">
                    {isDone ? 'check_circle' : 'pending'}
                  </span>
                  <span className="font-inter text-label-sm font-medium">{step.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Footer */}
      <Footer />
    </div>
  );
}
