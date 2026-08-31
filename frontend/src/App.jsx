// App.jsx — Multi-page layout matching Stitch design system
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Header from './components/Header';
import DiscoverPage from './pages/DiscoverPage';
import PlannerPage from './pages/PlannerPage';
import ExplorePage from './pages/ExplorePage';
import MyTripsPage from './pages/MyTripsPage';

export default function App() {
  return (
    <BrowserRouter>
      <div className="relative w-full min-h-screen bg-surface text-on-surface flex flex-col font-inter">
        {/* Global Fixed Header */}
        <Header />

        {/* Dynamic Route Pages */}
        <main className="flex-1 w-full flex flex-col">
          <Routes>
            <Route path="/" element={<DiscoverPage />} />
            <Route path="/discover" element={<DiscoverPage />} />
            <Route path="/plan" element={<PlannerPage />} />
            <Route path="/explore" element={<ExplorePage />} />
            <Route path="/destinations" element={<ExplorePage />} />
            <Route path="/my-trips" element={<MyTripsPage />} />
            <Route path="/itinerary" element={<MyTripsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
