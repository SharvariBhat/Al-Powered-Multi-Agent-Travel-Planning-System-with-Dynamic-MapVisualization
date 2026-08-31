// DiscoverPage.jsx — Full-fidelity Landing page from Stitch design (matches screen a867bb055e2c40349ae5e7458e220d15)
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import useMapStore from '../store/mapStore';
import useTripStore from '../store/tripStore';
import api from '../services/api';
import Footer from '../components/Footer';

export default function DiscoverPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const setDestination = useMapStore((s) => s.setDestination);
  const clearPlaces = useTripStore((s) => s.clearPlaces);

  const handleSearchSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!searchQuery.trim()) {
      navigate('/plan');
      return;
    }
    setLoading(true);
    try {
      const data = await api.get('/api/city/search', { params: { q: searchQuery } });
      if (data.results && data.results.length > 0) {
        const topResult = data.results[0];
        setDestination(topResult);
        clearPlaces();
      }
    } catch (err) {
      console.error('Search error:', err);
    } finally {
      setLoading(false);
      navigate('/plan');
    }
  };

  const handleQuickDestination = (destName) => {
    setSearchQuery(destName);
    api.get('/api/city/search', { params: { q: destName } })
      .then((data) => {
        if (data.results && data.results.length > 0) {
          setDestination(data.results[0]);
          clearPlaces();
        }
      })
      .catch(console.error)
      .finally(() => {
        navigate('/plan');
      });
  };

  return (
    <div className="w-full bg-surface">
      {/* 1. Hero Section */}
      <div
        className="relative w-full h-[870px] min-h-[700px] flex flex-col items-center justify-center pt-28 pb-24 px-6 md:px-margin-desktop bg-cover bg-center"
        style={{
          backgroundImage: `url('https://lh3.googleusercontent.com/aida-public/AB6AXuAt82tPt3528InxE7rHr5qiCEfY6o_ROToC8Xb_GbpDGcs-38h9xFF-bQiC3M4nNYMDGtxxKneQHI5Tx1zoCnK-zBvcTzRefs2ZPJti7NHYfOjzuWuzVXPAsZDz3ue3Ut1w5U0nzKzRaikQ6UWhFQ-Qm5refQmo_HSOIPFXKtWPXgZHgyHCrBD0xPKP7e4pvdTVFHKXHWZ2NjjVko11Dcjdf2ZkDSulpYK_jEBVCJ0kz1MDpMi3-QgOCQ')`,
        }}
      >
        {/* Gradient Scrim */}
        <div className="absolute inset-0 bg-gradient-to-t from-primary/95 via-primary/40 to-transparent mix-blend-multiply" />

        <div className="relative z-10 max-w-container-max w-full flex flex-col items-center text-center mt-auto mb-16">
          <h1 className="font-epilogue text-display-lg-mobile md:text-display-lg text-on-primary drop-shadow-xl max-w-4xl tracking-tighter">
            Plan Less.<br />
            <span className="text-tertiary-fixed">Travel More.</span>
          </h1>

          <p className="font-inter text-body-lg text-on-primary/90 max-w-2xl mt-8 font-light leading-relaxed">
            TripCraft uses AI to build smarter road trips across India—from places to stay and things to do, all the way to your itinerary and budget.
          </p>

          <div className="flex flex-col sm:flex-row gap-6 mt-12 w-full justify-center">
            <button
              onClick={() => navigate('/plan')}
              className="bg-secondary-container text-on-secondary-container font-inter text-label-md font-semibold px-8 py-4 rounded-full shadow-lg hover:shadow-xl hover:-translate-y-1 transition-all duration-300 cursor-pointer"
            >
              Plan My Trip
            </button>
            <button
              onClick={() => navigate('/explore')}
              className="bg-surface/15 backdrop-blur-md border border-white/20 text-on-primary font-inter text-label-md font-semibold px-8 py-4 rounded-full hover:bg-surface/30 transition-all duration-300 cursor-pointer"
            >
              Explore India
            </button>
          </div>
        </div>

        {/* Floating Integrated Search Bar */}
        <div className="absolute -bottom-10 left-1/2 -translate-x-1/2 w-full max-w-3xl px-4 z-20">
          <form
            onSubmit={handleSearchSubmit}
            className="bg-surface rounded-full shadow-2xl p-2.5 flex items-center gap-4 transition-transform hover:scale-[1.01] duration-300 border border-outline-variant/30"
          >
            <div className="w-12 h-12 rounded-full bg-surface-container-low flex items-center justify-center shrink-0 text-primary">
              <span className="material-symbols-outlined text-[24px]">search</span>
            </div>

            <div className="flex-1 flex flex-col justify-center">
              <span className="font-inter text-[11px] text-on-surface-variant uppercase tracking-widest font-semibold">
                Destination
              </span>
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-transparent text-primary font-inter text-body-md outline-none placeholder:text-on-surface-variant/50 font-medium"
                placeholder="Where do you want to go? e.g. Goa, Coorg, Manali, Jaipur"
                type="text"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="bg-primary text-on-primary font-inter text-label-md font-semibold px-8 py-4 rounded-full shadow-md hover:bg-inverse-surface transition-colors shrink-0 cursor-pointer disabled:opacity-50"
            >
              {loading ? 'Searching...' : 'Search'}
            </button>
          </form>
        </div>
      </div>

      {/* Spacing for floating search */}
      <div className="h-16 w-full" />

      {/* 2. The Art of Smart Travel (6-Step Grid) */}
      <section id="features" className="max-w-container-max mx-auto w-full px-6 md:px-margin-desktop py-20">
        <div className="flex flex-col md:flex-row gap-16 items-start">
          <div className="md:w-1/3 flex flex-col">
            <h2 className="font-epilogue text-headline-xl text-primary leading-tight font-bold">
              The Art of<br />Smart Travel.
            </h2>
            <p className="font-inter text-body-md text-on-surface-variant mt-6 max-w-sm leading-relaxed">
              A seamless flow from inspiration to execution. Our intelligence engine handles the logistics, so you can focus on the experience.
            </p>
          </div>

          <div className="md:w-2/3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-12 gap-y-16">
            {/* Step 1 */}
            <div className="flex flex-col gap-4 relative group cursor-pointer" onClick={() => navigate('/plan')}>
              <div className="w-16 h-16 rounded-full bg-primary-fixed-dim text-on-primary-fixed flex items-center justify-center group-hover:scale-110 transition-transform duration-500 shadow-sm">
                <span className="material-symbols-outlined text-[28px]">map</span>
              </div>
              <h3 className="font-epilogue text-headline-md text-primary font-bold">01. Choose Places</h3>
              <p className="font-inter text-body-md text-on-surface-variant">
                Select destinations or let our AI suggest hidden gems tailored to your vibe.
              </p>
            </div>

            {/* Step 2 */}
            <div className="flex flex-col gap-4 relative group cursor-pointer" onClick={() => navigate('/plan')}>
              <div className="w-16 h-16 rounded-full bg-secondary-fixed-dim text-on-secondary-fixed flex items-center justify-center group-hover:scale-110 transition-transform duration-500 shadow-sm">
                <span className="material-symbols-outlined text-[28px]">route</span>
              </div>
              <h3 className="font-epilogue text-headline-md text-primary font-bold">02. Build Route</h3>
              <p className="font-inter text-body-md text-on-surface-variant">
                Optimize your journey for scenic drives, minimal travel time, or specific stops with OSRM.
              </p>
            </div>

            {/* Step 3 */}
            <div className="flex flex-col gap-4 relative group cursor-pointer" onClick={() => navigate('/plan')}>
              <div className="w-16 h-16 rounded-full bg-tertiary-fixed text-on-tertiary-fixed flex items-center justify-center group-hover:scale-110 transition-transform duration-500 shadow-sm">
                <span className="material-symbols-outlined text-[28px]">hotel</span>
              </div>
              <h3 className="font-epilogue text-headline-md text-primary font-bold">03. Pick Stay</h3>
              <p className="font-inter text-body-md text-on-surface-variant">
                Curated accommodations that match your style, from boutique homestays to luxury resorts.
              </p>
            </div>

            {/* Step 4 */}
            <div className="flex flex-col gap-4 relative group cursor-pointer" onClick={() => navigate('/plan')}>
              <div className="w-16 h-16 rounded-full bg-surface-container-high text-primary flex items-center justify-center group-hover:scale-110 transition-transform duration-500 shadow-sm">
                <span className="material-symbols-outlined text-[28px]">location_on</span>
              </div>
              <h3 className="font-epilogue text-headline-md text-primary font-bold">04. Discover</h3>
              <p className="font-inter text-body-md text-on-surface-variant">
                Uncover highly-rated local eateries, experiences, and off-the-beaten-path trails.
              </p>
            </div>

            {/* Step 5 */}
            <div className="flex flex-col gap-4 relative group cursor-pointer" onClick={() => navigate('/my-trips')}>
              <div className="w-16 h-16 rounded-full bg-surface-container-high text-primary flex items-center justify-center group-hover:scale-110 transition-transform duration-500 shadow-sm">
                <span className="material-symbols-outlined text-[28px]">view_timeline</span>
              </div>
              <h3 className="font-epilogue text-headline-md text-primary font-bold">05. Auto-Itinerary</h3>
              <p className="font-inter text-body-md text-on-surface-variant">
                Watch as a perfectly paced, day-by-day plan assembles itself instantly.
              </p>
            </div>

            {/* Step 6 */}
            <div className="flex flex-col gap-4 relative group cursor-pointer" onClick={() => navigate('/my-trips')}>
              <div className="w-16 h-16 rounded-full bg-surface-container-high text-primary flex items-center justify-center group-hover:scale-110 transition-transform duration-500 shadow-sm">
                <span className="material-symbols-outlined text-[28px]">account_balance_wallet</span>
              </div>
              <h3 className="font-epilogue text-headline-md text-primary font-bold">06. Budgets</h3>
              <p className="font-inter text-body-md text-on-surface-variant">
                Real-time cost projections across all categories to keep you fully informed.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Your Entire Trip, Mapped Out */}
      <section className="w-full bg-surface-container-lowest py-24 px-6 md:px-margin-desktop border-y border-outline-variant/20">
        <div className="max-w-container-max mx-auto flex flex-col lg:flex-row items-center gap-20">
          <div className="lg:w-1/2 flex flex-col gap-8">
            <h2 className="font-epilogue text-headline-xl text-primary font-bold">
              Your Entire Trip,<br />Mapped Out.
            </h2>
            <p className="font-inter text-body-lg text-on-surface-variant leading-relaxed">
              Forget switching between a dozen tabs. TripCraft uses a map-first interface. See exactly where your hotel is relative to your planned activities, optimized routes, and travel hubs.
            </p>
            <ul className="flex flex-col gap-5 mt-2">
              <li className="flex items-center gap-4">
                <div className="w-3 h-3 rounded-full bg-secondary" />
                <span className="font-inter text-label-md text-primary uppercase tracking-widest font-semibold">
                  Spatial Awareness & Proximity Logic
                </span>
              </li>
              <li className="flex items-center gap-4">
                <div className="w-3 h-3 rounded-full bg-tertiary" />
                <span className="font-inter text-label-md text-primary uppercase tracking-widest font-semibold">
                  Interactive Waypoint Plotting
                </span>
              </li>
              <li className="flex items-center gap-4">
                <div className="w-3 h-3 rounded-full bg-primary-fixed-dim" />
                <span className="font-inter text-label-md text-primary uppercase tracking-widest font-semibold">
                  Real-time OpenStreetMap Routing
                </span>
              </li>
            </ul>
            <div className="pt-4">
              <button
                onClick={() => navigate('/plan')}
                className="bg-primary text-on-primary font-inter text-label-md font-semibold px-8 py-3.5 rounded-full shadow-md hover:bg-inverse-surface transition-colors inline-flex items-center gap-2 cursor-pointer"
              >
                <span>Launch Interactive Map</span>
                <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
              </button>
            </div>
          </div>

          <div className="lg:w-1/2 w-full relative h-[480px] rounded-[32px] overflow-hidden shadow-2xl group border border-outline-variant/30">
            <div
              className="w-full h-full bg-cover bg-center transition-transform duration-1000 group-hover:scale-105"
              style={{
                backgroundImage: `url('https://lh3.googleusercontent.com/aida-public/AB6AXuDjXq-h2Yojh32jOrvThx18dB1BQ6sRAa6FtEJDb3qPD1D6hLja0qIEAWUrmOwb-iNiMc8d5rREKaTk-URfaSruFM9kOUvGQzHuuEdDQlaDv95OzyxrE1wT5vkiZshH5wMl5rlZmLV8xypaJGaOO8Hxt2QwkuXVFrJnH0iyf7vd61TiBTNMrSOQ1Co7tbUDlfjkMitcStdo2iuhn_rgOUgYTnzEVDQMwaDoVPW0p1b6nC25DEO_Uny0vQ')`,
              }}
            />
            {/* Mock Map UI Elements overlay */}
            <div className="absolute top-6 left-6 flex flex-col gap-3">
              <div
                onClick={() => handleQuickDestination('Kerala')}
                className="bg-surface text-primary px-4 py-2.5 rounded-full shadow-lg flex items-center gap-2 hover:scale-110 transition-transform cursor-pointer border border-outline-variant/20"
              >
                <span className="material-symbols-outlined text-[18px] text-tertiary">hotel</span>
                <span className="font-inter text-label-sm font-bold">₹4,500/night</span>
              </div>
              <div
                onClick={() => handleQuickDestination('Goa')}
                className="bg-primary text-on-primary px-4 py-2.5 rounded-full shadow-lg flex items-center gap-2 ml-10 hover:scale-110 transition-transform cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">kayaking</span>
                <span className="font-inter text-label-sm font-bold">Houseboat Tour</span>
              </div>
            </div>
            <div className="absolute bottom-6 right-6 bg-surface/90 backdrop-blur-md px-4 py-2 rounded-full text-xs font-medium text-primary shadow-md">
              📍 Kerala Backwaters Circuit
            </div>
          </div>
        </div>
      </section>

      {/* 4. AI Travel Intelligence (7 Agents Bento Grid) */}
      <section id="agents" className="max-w-container-max mx-auto w-full px-6 md:px-margin-desktop py-24">
        <div className="mb-16 flex flex-col md:flex-row justify-between items-end gap-8">
          <div>
            <span className="font-inter text-label-sm text-secondary uppercase tracking-widest font-semibold block mb-2">
              Multi-Agent Architecture
            </span>
            <h2 className="font-epilogue text-headline-xl text-primary font-bold">
              Intelligence Inside.
            </h2>
            <p className="font-inter text-body-md text-on-surface-variant mt-3 max-w-lg leading-relaxed">
              Seven specialized AI agents work in tandem via Socket.IO to craft your itinerary. Think of them as your personal travel concierge team.
            </p>
          </div>
          <button
            onClick={() => navigate('/plan')}
            className="bg-surface border border-outline-variant/40 text-primary font-inter text-label-md font-semibold px-6 py-3 rounded-full shadow-sm hover:shadow-md hover:border-primary transition-all cursor-pointer"
          >
            Test All 7 Agents Live
          </button>
        </div>

        {/* Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Card 1: Route Intelligence & Itinerary */}
          <div className="md:col-span-2 rounded-3xl bg-surface-container overflow-hidden p-10 flex flex-col justify-between hover:bg-surface-container-high transition-colors shadow-sm relative border border-outline-variant/20 min-h-[300px]">
            <div className="z-10 w-full max-w-md">
              <span className="font-inter text-label-sm text-on-surface-variant uppercase tracking-widest mb-3 block font-semibold">
                Core Engine • Agent 1 & 4
              </span>
              <h3 className="font-epilogue text-headline-lg text-primary font-bold">
                Route Intelligence & Itinerary Generation
              </h3>
              <p className="font-inter text-body-md text-on-surface-variant mt-4 leading-relaxed">
                Complex multi-stop routing solved in milliseconds with OSRM and Groq LLMs. Our system calculates drive times, optimal departure windows, and sequentially builds day-plans that actually make sense in the real world.
              </p>
            </div>
            {/* SVG Network Graphic */}
            <div className="absolute -bottom-10 -right-10 w-80 h-80 opacity-15 text-primary pointer-events-none">
              <svg fill="none" stroke="currentColor" strokeWidth="1" viewBox="0 0 100 100">
                <circle cx="20" cy="50" fill="currentColor" r="3" />
                <circle cx="50" cy="20" fill="currentColor" r="4" />
                <circle cx="80" cy="50" fill="currentColor" r="5" />
                <circle cx="50" cy="80" fill="currentColor" r="3" />
                <path d="M20,50 Q35,35 50,20 Q65,35 80,50 Q65,65 50,80 Q35,65 20,50Z" />
                <path d="M20,50 L80,50 M50,20 L50,80" />
              </svg>
            </div>
          </div>

          {/* Card 2: Stay Recommendations */}
          <div className="rounded-3xl bg-tertiary-fixed-dim text-on-tertiary-fixed p-8 flex flex-col justify-between shadow-sm hover:-translate-y-1 transition-transform min-h-[300px]">
            <span className="material-symbols-outlined text-[36px]">hotel_class</span>
            <div>
              <span className="font-inter text-[11px] uppercase tracking-widest font-semibold opacity-80 block mb-1">Agent 2</span>
              <h3 className="font-epilogue text-headline-md font-bold">Stay Recommendations</h3>
              <p className="font-inter text-body-md opacity-85 mt-2 leading-relaxed">
                AI-matched accommodations prioritizing location logic, centrality scores, and budget tier.
              </p>
            </div>
          </div>

          {/* Card 3: Local Discovery */}
          <div className="rounded-3xl bg-secondary text-on-secondary p-8 flex flex-col justify-between shadow-sm hover:-translate-y-1 transition-transform min-h-[260px]">
            <span className="material-symbols-outlined text-[36px]">explore</span>
            <div>
              <span className="font-inter text-[11px] uppercase tracking-widest font-semibold opacity-80 block mb-1">Agent 3</span>
              <h3 className="font-epilogue text-headline-md font-bold">Local Discovery</h3>
              <p className="font-inter text-body-md opacity-90 mt-2 leading-relaxed">
                Going beyond generic top-10 lists to find authentic cultural attractions, food hubs, and scenic vistas.
              </p>
            </div>
          </div>

          {/* Card 4: Budget Calculation */}
          <div className="rounded-3xl bg-surface-container p-8 flex flex-col justify-between shadow-sm hover:shadow-md transition-shadow border border-outline-variant/20 min-h-[260px]">
            <span className="material-symbols-outlined text-[36px] text-primary">account_balance_wallet</span>
            <div>
              <span className="font-inter text-[11px] text-on-surface-variant uppercase tracking-widest font-semibold block mb-1">Agent 7</span>
              <h3 className="font-epilogue text-headline-md text-primary font-bold">Budget Calculation</h3>
              <p className="font-inter text-body-md text-on-surface-variant mt-2">
                Dynamic cost tracking across stays, local rentals, transit, food, and activities.
              </p>
            </div>
          </div>

          {/* Card 5: Transport & Rentals */}
          <div className="rounded-3xl bg-primary-fixed text-on-primary-fixed p-8 flex flex-col justify-between shadow-sm hover:shadow-md transition-shadow min-h-[260px]">
            <div className="flex items-center justify-between">
              <span className="material-symbols-outlined text-[36px]">directions_car</span>
              <span className="material-symbols-outlined text-[36px] opacity-30">two_wheeler</span>
            </div>
            <div>
              <span className="font-inter text-[11px] uppercase tracking-widest font-semibold opacity-70 block mb-1">Agent 5 & 6</span>
              <h3 className="font-epilogue text-headline-md font-bold">Transit & Local Rentals</h3>
              <p className="font-inter text-body-md opacity-85 mt-2">
                Real-world inter-city trains/flights and local scooter & car rental recommendations.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Budget Transparency Section */}
      <section id="budget" className="w-full bg-primary text-on-primary py-28 px-6 md:px-margin-desktop my-12">
        <div className="max-w-container-max mx-auto flex flex-col md:flex-row gap-20 items-center">
          <div className="md:w-1/2 flex flex-col gap-8">
            <span className="font-inter text-label-md text-secondary-fixed-dim uppercase tracking-widest font-semibold">
              Radical Transparency
            </span>
            <h2 className="font-epilogue text-headline-xl text-white font-bold leading-tight">
              No Surprises.<br />
              Know the Cost.
            </h2>
            <p className="font-inter text-body-lg text-on-primary/75 leading-relaxed">
              Our Budget agent calculates real-time estimates based on live data, regional pricing norms, and your specific travel tier. We break it down item-by-item so you can splurge where it matters.
            </p>
            <div className="pt-2">
              <button
                onClick={() => navigate('/plan')}
                className="bg-secondary-container text-on-secondary-container font-inter text-label-md font-semibold px-8 py-3.5 rounded-full shadow-lg hover:shadow-xl transition-all cursor-pointer"
              >
                Calculate My Trip Cost
              </button>
            </div>
          </div>

          {/* Budget Breakdown Card */}
          <div className="md:w-1/2 w-full bg-surface-container/10 backdrop-blur-xl rounded-3xl p-8 shadow-2xl border border-white/10">
            <div className="flex justify-between items-end mb-8 border-b border-outline/20 pb-6">
              <div>
                <h4 className="font-epilogue text-headline-md text-white font-bold">3 Days in Goa</h4>
                <span className="font-inter text-label-sm text-on-primary/60">
                  Moderate Tier • 2 Travelers
                </span>
              </div>
              <div className="text-right">
                <span className="block font-inter text-label-sm text-on-primary/60">Total est.</span>
                <span className="font-epilogue text-headline-lg text-secondary-fixed-dim font-bold">
                  ₹ 42,500
                </span>
              </div>
            </div>

            <div className="space-y-6">
              {/* Stay */}
              <div className="flex items-center justify-between group">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center">
                    <span className="material-symbols-outlined text-[18px]">bed</span>
                  </div>
                  <span className="font-inter text-body-md text-white">Boutique Stay (2 nights)</span>
                </div>
                <div className="flex items-center gap-4 w-1/2">
                  <div className="h-1.5 bg-white/15 rounded-full flex-1 overflow-hidden">
                    <div className="h-full bg-secondary-fixed-dim w-[45%]" />
                  </div>
                  <span className="font-inter text-label-md text-white w-20 text-right font-semibold">
                    ₹ 18,000
                  </span>
                </div>
              </div>

              {/* Food */}
              <div className="flex items-center justify-between group">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center">
                    <span className="material-symbols-outlined text-[18px]">restaurant</span>
                  </div>
                  <span className="font-inter text-body-md text-white">Dining & Drinks</span>
                </div>
                <div className="flex items-center gap-4 w-1/2">
                  <div className="h-1.5 bg-white/15 rounded-full flex-1 overflow-hidden">
                    <div className="h-full bg-secondary-fixed-dim w-[30%]" />
                  </div>
                  <span className="font-inter text-label-md text-white w-20 text-right font-semibold">
                    ₹ 12,000
                  </span>
                </div>
              </div>

              {/* Transport */}
              <div className="flex items-center justify-between group">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center">
                    <span className="material-symbols-outlined text-[18px]">local_taxi</span>
                  </div>
                  <span className="font-inter text-body-md text-white">Local Scooter / Cabs</span>
                </div>
                <div className="flex items-center gap-4 w-1/2">
                  <div className="h-1.5 bg-white/15 rounded-full flex-1 overflow-hidden">
                    <div className="h-full bg-secondary-fixed-dim w-[15%]" />
                  </div>
                  <span className="font-inter text-label-md text-white w-20 text-right font-semibold">
                    ₹ 6,500
                  </span>
                </div>
              </div>

              {/* Activities */}
              <div className="flex items-center justify-between group">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center">
                    <span className="material-symbols-outlined text-[18px]">sailing</span>
                  </div>
                  <span className="font-inter text-body-md text-white">Experiences & Forts</span>
                </div>
                <div className="flex items-center gap-4 w-1/2">
                  <div className="h-1.5 bg-white/15 rounded-full flex-1 overflow-hidden">
                    <div className="h-full bg-secondary-fixed-dim w-[10%]" />
                  </div>
                  <span className="font-inter text-label-md text-white w-20 text-right font-semibold">
                    ₹ 6,000
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Final Call to Action */}
      <section className="w-full flex flex-col items-center justify-center py-28 px-6 text-center">
        <h2 className="font-epilogue text-display-lg-mobile md:text-display-lg text-primary mb-8 tracking-tighter font-bold">
          Your next trip<br />starts here.
        </h2>
        <button
          onClick={() => navigate('/plan')}
          className="bg-secondary text-on-secondary font-inter text-label-md font-semibold px-10 py-5 rounded-full shadow-lg hover:shadow-2xl hover:scale-105 transition-all duration-300 cursor-pointer"
        >
          Start Planning for Free
        </button>
      </section>

      {/* Footer */}
      <Footer />
    </div>
  );
}
