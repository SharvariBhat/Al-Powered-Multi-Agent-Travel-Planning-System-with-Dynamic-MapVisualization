// PipelineBar.jsx — Stitch floating multi-agent pipeline status & trigger bar
import { useState, useEffect } from 'react';
import { io } from 'socket.io-client';
import useMapStore from '../store/mapStore';
import useTripStore from '../store/tripStore';

let socket = null;

export default function PipelineBar() {
  const [pipelineRunning, setPipelineRunning] = useState(false);
  const [activeAgent, setActiveAgent] = useState('');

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
    socket = io('http://localhost:8000', { transports: ['websocket'] });

    socket.on('agentUpdate', ({ agent, status, data }) => {
      if (status === 'running') {
        setActiveAgent(`AI Agent: ${agent.replace('_', ' ')}...`);
      } else if (status === 'completed' && data) {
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
      setActiveAgent('✓ All 7 AI Agents Finished!');
      setTimeout(() => setActiveAgent(''), 5000);
    });

    return () => {
      if (socket) socket.disconnect();
    };
  }, []);

  if (!destination || selectedPlaces.length < 2) return null;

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
    <div className="fixed top-24 right-6 z-20 flex items-center gap-3">
      <button
        onClick={handleStartPipeline}
        disabled={pipelineRunning}
        className="px-5 py-3 rounded-full font-inter text-label-sm font-semibold uppercase tracking-wider
          bg-secondary text-on-secondary shadow-lg hover:bg-secondary-container hover:text-on-secondary-container
          transition-all duration-300 cursor-pointer disabled:opacity-75 flex items-center gap-2"
      >
        <span className="material-symbols-outlined text-[18px]">
          {pipelineRunning ? 'progress_activity' : 'auto_awesome'}
        </span>
        <span>{pipelineRunning ? activeAgent : 'Auto-Plan Entire Trip'}</span>
      </button>
    </div>
  );
}
