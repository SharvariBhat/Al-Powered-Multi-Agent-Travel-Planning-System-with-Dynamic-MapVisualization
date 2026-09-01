// PipelineBar.jsx — Stitch floating multi-agent pipeline status & trigger bar
import { useState, useEffect } from 'react';
import { io } from 'socket.io-client';
import useMapStore from '../store/mapStore';
import useTripStore from '../store/tripStore';
import api from '../services/api';

let socket = null;

export default function PipelineBar() {
  const [pipelineRunning, setPipelineRunning] = useState(false);
  const [activeAgent, setActiveAgent] = useState('');
  const [routeLoading, setRouteLoading] = useState(false);
  const [showPipeline, setShowPipeline] = useState(false);

  const destination = useMapStore((s) => s.destination);
  const selectedPlaces = useTripStore((s) => s.selectedPlaces);
  const setRoute = useTripStore((s) => s.setRoute);
  const setRecommendedStays = useTripStore((s) => s.setRecommendedStays);
  const setSelectedStay = useTripStore((s) => s.setSelectedStay);
  const setNearbyPois = useTripStore((s) => s.setNearbyPois);
  const setItinerary = useTripStore((s) => s.setItinerary);
  const setTransportOptions = useTripStore((s) => s.setTransportOptions);
  const setRentalOptions = useTripStore((s) => s.setRentalOptions);
  const setBudgetBreakdown = useTripStore((s) => s.setBudgetBreakdown);

  useEffect(() => {
    socket = io(import.meta.env.VITE_API_URL || '/', { transports: ['websocket', 'polling'] });

    socket.on('agentUpdate', ({ agent, status, data }) => {
      if (status === 'running') {
        setActiveAgent(`AI Agent: ${agent.replace('_', ' ')}...`);
      } else if (status === 'completed' && data) {
        if (agent === 'route_planner') setRoute(data);
        if (agent === 'stay_recommender') {
          setRecommendedStays(data.stays || []);
          if (data.selectedStay) setSelectedStay(data.selectedStay);
        }
        if (agent === 'poi_explorer') setNearbyPois(data || []);
        if (agent === 'itinerary_builder') setItinerary(data?.itinerary || data);
        if (agent === 'travel_route') setTransportOptions(data.options || []);
        if (agent === 'rental') setRentalOptions(data.rentals || data || []);
        if (agent === 'budget') setBudgetBreakdown(data.budget || data);
      }
    });

    socket.on('pipelineComplete', () => {
      setPipelineRunning(false);
      setActiveAgent('✓ All 7 AI Agents Finished!');
      setTimeout(() => setActiveAgent(''), 5000);
    });

    socket.on('pipelineError', ({ error }) => {
      console.error('Pipeline error received:', error);
      setPipelineRunning(false);
      setActiveAgent(`⚠️ Error: ${error || 'Pipeline failed'}`);
      setTimeout(() => setActiveAgent(''), 6000);
    });

    return () => {
      if (socket) socket.disconnect();
    };
  }, []);

  if (!destination || selectedPlaces.length < 2) return null;

  const handleFindOptimalRoute = async () => {
    if (selectedPlaces.length < 2) return;

    setRouteLoading(true);
    try {
      const places = selectedPlaces.map((place) => ({
        name: place.name,
        coordinates: place.coordinates,
      }));

      const res = await api.post('/api/trip/route', { places });
      const routeData = res.data || res;
      setRoute(routeData);
    } catch (error) {
      console.error('Optimal route failed:', error);
      alert(error?.message || 'Could not find the optimal route.');
    } finally {
      setRouteLoading(false);
    }
  };

  const handleStartPipeline = () => {
    setPipelineRunning(true);
    setActiveAgent('Starting 7-agent pipeline...');
    socket.emit('planTrip', {
      places: selectedPlaces,
      origin: 'Bangalore',
      num_days: 3,
      num_people: 2,
      budget_pref: 'moderate',
      destination: destination.place_name.split(',')[0],
    });
  };

  return (
    <div className="fixed top-20 right-3 z-20 sm:top-24 sm:right-6">
      <div className="w-[min(88vw,240px)] rounded-2xl border border-outline-variant/30 bg-surface-container-low/95 p-2 shadow-lg backdrop-blur-sm">
        <div className="flex flex-col gap-2">
          <button
            onClick={handleFindOptimalRoute}
            disabled={routeLoading || pipelineRunning}
            className="px-3 py-2.5 sm:px-4 sm:py-2.5 rounded-xl font-inter text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.12em]
              bg-primary text-on-primary shadow-md hover:bg-primary-container hover:text-on-primary-container
              transition-all duration-300 cursor-pointer disabled:opacity-75 flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[15px] sm:text-[16px]">
              {routeLoading ? 'progress_activity' : 'route'}
            </span>
            <span>{routeLoading ? 'Finding route...' : 'Find Optimal Route'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowPipeline((prev) => !prev)}
            className="px-2.5 py-1.5 rounded-lg border border-outline-variant/40 bg-surface text-[9px] sm:text-[10px] font-medium uppercase tracking-[0.12em] text-on-surface-variant hover:text-primary"
          >
            {showPipeline ? 'Hide pipeline' : 'Use full pipeline'}
          </button>

          {showPipeline && (
            <button
              onClick={handleStartPipeline}
              disabled={pipelineRunning}
              className="px-3 py-2.5 sm:px-4 sm:py-2.5 rounded-xl font-inter text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.12em]
                bg-secondary text-on-secondary shadow-md hover:bg-secondary-container hover:text-on-secondary-container
                transition-all duration-300 cursor-pointer disabled:opacity-75 flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[15px] sm:text-[16px]">
                {pipelineRunning ? 'progress_activity' : 'auto_awesome'}
              </span>
              <span>{pipelineRunning ? activeAgent : 'Auto-Plan Entire Trip'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
