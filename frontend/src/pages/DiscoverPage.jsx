import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import useMapStore from '../store/mapStore';
import useTripStore from '../store/tripStore';
import api from '../services/api';

import HeroSection from '../components/discover/HeroSection';
import HowItWorks from '../components/discover/HowItWorks';
import TripMapSection from '../components/discover/TripMapSection';
import IntelligenceSection from '../components/discover/IntelligenceSection';
import BudgetSection from '../components/discover/BudgetSection';
import FinalCTA from '../components/discover/FinalCTA';
import AgentsModal from '../components/discover/AgentsModal';
import Footer from '../components/Footer';

export default function DiscoverPage() {
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [showAgentsModal, setShowAgentsModal] = useState(false);

  const setDestination = useMapStore((s) => s.setDestination);
  const clearPlaces = useTripStore((s) => s.clearPlaces);

  const handleSearchSubmit = async (e) => {
    e.preventDefault();

    if (!searchQuery.trim()) {
      navigate('/plan');
      return;
    }

    setLoading(true);

    try {
      const data = await api.get('/api/city/search', {
        params: {
          q: searchQuery,
        },
      });

      if (data.results?.length > 0) {
        setDestination(data.results[0]);
        clearPlaces();
      }
    } catch (error) {
      console.error('Search error:', error);
    } finally {
      setLoading(false);
      navigate('/plan');
    }
  };

  const handleQuickDestination = async (destinationName) => {
    setSearchQuery(destinationName);

    try {
      const data = await api.get('/api/city/search', {
        params: {
          q: destinationName,
        },
      });

      if (data.results?.length > 0) {
        setDestination(data.results[0]);
        clearPlaces();
      }
    } catch (error) {
      console.error('Destination search error:', error);
    } finally {
      navigate('/plan');
    }
  };

  return (
    <div className="w-full bg-surface">

      <HeroSection
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        loading={loading}
        onSearch={handleSearchSubmit}
      />

      <HowItWorks
        navigate={navigate}
      />

      <TripMapSection
        onDestinationClick={() =>
          handleQuickDestination('Kerala')
        }
      />

      <IntelligenceSection
        onOpenAgents={() => setShowAgentsModal(true)}
      />

      <BudgetSection />

      <FinalCTA
        onStartPlanning={() => navigate('/plan')}
      />

      <AgentsModal
        open={showAgentsModal}
        onClose={() => setShowAgentsModal(false)}
        onLaunchPlanner={() => {
          setShowAgentsModal(false);
          navigate('/plan');
        }}
      />

      <Footer />
    </div>
  );
}