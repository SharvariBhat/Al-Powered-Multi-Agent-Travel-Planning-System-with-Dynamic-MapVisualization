// ExplorePage.jsx — Full-fidelity Explore Destinations catalog from Stitch design (screen ec021ff8c1e84959af2c36699e33d093)
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import useMapStore from '../store/mapStore';
import useTripStore from '../store/tripStore';
import api from '../services/api';
import Footer from '../components/Footer';

const POPULAR_DESTINATIONS = [
  {
    id: 'goa',
    name: 'Goa',
    state: 'Goa, India',
    tagline: 'Coastal serenity & vibrant heritage',
    center: [73.83, 15.49],
    bbox: [73.68, 14.9, 74.34, 15.8],
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCkSm_9ZCUZDzpE1lDBzvkPEHuJ3E4XVrg_sVD3CkVggLUqzJFWwjZ8fJLeAYKn7Ni4IIqDeji00OxA65hWwvc8DyaSDaMOMatsABaOUio7r7Ra5e_flYvmXdz5_J-4Q1zZ_hkuIzvN3_HS0k5mpfj-ZUxy367w72TrqfaAFOH3xeq4o5xOV1-G-i0-WlkZS7eurLdvwv4bqmYDYNJlv6utOPNAcnPu5FRv8ZzUXuaTAF0FX9v9iri4AQ',
    places: [
      { id: 'p1', name: 'Baga Beach', category: 'beach', rating: 4.8, description: 'Golden sands, vibrant beach shacks, and exhilarating water sports along the Arabian Sea.', image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDg90FkON_eHS2rU_SFt1r7IBjC2xhYv9f42aGC_OV-pTylVJbrwXauzRFitnoxGJ8c9dV1wLnx56y-_ENSf4r-WSBFP15AzLJ9dTGs-fAMSjUTBv0nmjpriGIjm8X3gkkKHRAUZBYhB5qMg89jPrrlqFCLMfMTelY7PNi6QN68xCuU4KtuxhGd-QbYmLo9PvsH-TBmc8xkegdp4fnIjDMhadmiGmieGEgZLHQyMql-PDqMMEVxpp4MTA', coordinates: [73.7517, 15.5553] },
      { id: 'p2', name: 'Aguada Fort', category: 'fort', rating: 4.7, description: '17th-century Portuguese fortress and lighthouse offering sweeping panoramic ocean vistas.', image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDnT-Bi0eIG1RUCDTHV2_IM-uCajf2IoKEIk2iA-pLKJtnqyDbdEMbG8YnW4lQTC7sZFKblJgzSATiYydc96v5ABNQPRqLGtKbroUHth7Cs4jxyfKVgo7qVYyl4YeSmynD0IZ5BeZ9nSpjTolGHGK_YoRZILX7WTH6XFNR5VV87KT1v_spwdZ4PE7OHEcmAmG-ns6EFZ1e5nCWkn19mEsejZaD8SpF_gTKSXikC5EvFVmV_VFqt07d_Sw', coordinates: [73.7736, 15.4926] },
      { id: 'p3', name: 'Dudhsagar Falls', category: 'waterfall', rating: 4.9, description: 'Four-tiered cascading waterfall surrounded by dense tropical foliage in Bhagwan Mahaveer Sanctuary.', image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBVOh0AFS7GD9HVcVHFCovEgDOCpWBPj-PblShyYvGNg7COAZ9EbW9E8GejfyUrIZ9G9b0FjEJY57Ph5_sfUVW-PX5ir97lHPPEeadWLQc4wfTMPEDWW1ZdvDN4AghUlKdnoyDNt7x9ToP_MHbu7vqZoOuq2-USC3U6iefhiOkF3FGopjH5vgu6PyY-M9jyzVUW76MRWhsd-fi3A77r6NyjGHatmm6Cdterr1hPFiHqDzIi_QFGxNVArQ', coordinates: [74.3143, 15.3144] },
      { id: 'p4', name: 'Basilica of Bom Jesus', category: 'temple', rating: 4.8, description: 'UNESCO World Heritage monument showcasing Baroque Catholic architecture in Old Goa.', image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAkNPxvARgi34QsCTZUiTkP7RDIeeM6R_Hoa6FtfqP8fEdJ7XD4oThVWqiwhL6ehrMcXtEsGT2r9ctlKDL0H6bWqsHusDmA8agJvWesb21n5gHIx6eQnFSW_FXQEVwGMcGQsLTDIxt0hVMrkAuK_DbuLrJMuiZ0mQyRWkoSD58xCn47jokFoq6xIuz0C-qnelDh7xkPKdoMswEIhgTvAJ4n6K-ONv4uUP7GG3-JUVOkeb0Wa2Boh9VJLQ', coordinates: [73.9116, 15.5009] },
    ],
  },
  {
    id: 'kerala',
    name: 'Kerala Backwaters & Hills',
    state: 'Kerala, India',
    tagline: 'Lush tea plantations & tranquil lagoons',
    center: [76.32, 9.49],
    bbox: [75.8, 8.5, 77.2, 10.5],
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDjXq-h2Yojh32jOrvThx18dB1BQ6sRAa6FtEJDb3qPD1D6hLja0qIEAWUrmOwb-iNiMc8d5rREKaTk-URfaSruFM9kOUvGQzHuuEdDQlaDv95OzyxrE1wT5vkiZshH5wMl5rlZmLV8xypaJGaOO8Hxt2QwkuXVFrJnH0iyf7vd61TiBTNMrSOQ1Co7tbUDlfjkMitcStdo2iuhn_rgOUgYTnzEVDQMwaDoVPW0p1b6nC25DEO_Uny0vQ',
    places: [
      { id: 'k1', name: 'Alleppey Backwaters', category: 'nature', rating: 4.9, description: 'Scenic network of canals, lagoons, and overnight traditional houseboats.', coordinates: [76.3388, 9.4981] },
      { id: 'k2', name: 'Munnar Tea Estates', category: 'nature', rating: 4.8, description: 'Rolling emerald green hills, mist-covered valleys, and heritage tea museums.', coordinates: [77.0595, 10.0889] },
      { id: 'k3', name: 'Fort Kochi Heritage', category: 'fort', rating: 4.7, description: 'Colonial quarters, historic Chinese fishing nets, and chic art cafes.', coordinates: [76.2415, 9.9634] },
    ],
  },
  {
    id: 'rajasthan',
    name: 'Jaipur & Udaipur',
    state: 'Rajasthan, India',
    tagline: 'Royal palaces & golden sandstone forts',
    center: [75.78, 26.91],
    bbox: [73.5, 24.5, 76.5, 27.5],
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAt82tPt3528InxE7rHr5qiCEfY6o_ROToC8Xb_GbpDGcs-38h9xFF-bQiC3M4nNYMDGtxxKneQHI5Tx1zoCnK-zBvcTzRefs2ZPJti7NHYfOjzuWuzVXPAsZDz3ue3Ut1w5U0nzKzRaikQ6UWhFQ-Qm5refQmo_HSOIPFXKtWPXgZHgyHCrBD0xPKP7e4pvdTVFHKXHWZ2NjjVko11Dcjdf2ZkDSulpYK_jEBVCJ0kz1MDpMi3-QgOCQ',
    places: [
      { id: 'r1', name: 'Amer Fort', category: 'fort', rating: 4.9, description: 'Majestic hilltop fortress overlooking Maota Lake with grand courtyards.', coordinates: [75.8513, 26.9855] },
      { id: 'r2', name: 'Hawa Mahal', category: 'attraction', rating: 4.7, description: 'Iconic Palace of Winds crafted from red and pink sandstone.', coordinates: [75.8267, 26.9239] },
      { id: 'r3', name: 'City Palace Udaipur', category: 'palace', rating: 4.9, description: 'Opulent lakeside palace complex blending Rajasthani and Mughal architecture.', coordinates: [73.6835, 24.5764] },
    ],
  },
];

export default function ExplorePage() {
  const [selectedDestIndex, setSelectedDestIndex] = useState(0);
  const [filterCategory, setFilterCategory] = useState('all');
  const navigate = useNavigate();

  const setDestination = useMapStore((s) => s.setDestination);
  const selectedPlaces = useTripStore((s) => s.selectedPlaces);
  const addPlace = useTripStore((s) => s.addPlace);
  const removePlace = useTripStore((s) => s.removePlace);
  const clearPlaces = useTripStore((s) => s.clearPlaces);

  const currentDest = POPULAR_DESTINATIONS[selectedDestIndex];

  const isPlaceSelected = (id) => selectedPlaces.some((p) => p.id === id);

  const handleTogglePlace = (place) => {
    if (isPlaceSelected(place.id)) {
      removePlace(place.id);
    } else {
      addPlace(place);
    }
  };

  const handleSelectDestination = (index) => {
    setSelectedDestIndex(index);
    const dest = POPULAR_DESTINATIONS[index];
    setDestination({
      place_name: `${dest.name}, ${dest.state}`,
      center: dest.center,
      bbox: dest.bbox,
    });
  };

  const handlePlanThisCircuit = () => {
    setDestination({
      place_name: `${currentDest.name}, ${currentDest.state}`,
      center: currentDest.center,
      bbox: currentDest.bbox,
    });
    // Add first 2 places if none selected
    if (selectedPlaces.length === 0 && currentDest.places.length >= 2) {
      addPlace(currentDest.places[0]);
      addPlace(currentDest.places[1]);
    }
    navigate('/plan');
  };

  const filteredPlaces = filterCategory === 'all'
    ? currentDest.places
    : currentDest.places.filter((p) => p.category === filterCategory);

  return (
    <div className="w-full bg-surface pt-20">
      {/* Top Banner */}
      <div className="bg-surface-container-low px-6 md:px-margin-desktop py-12 border-b border-outline-variant/30">
        <div className="max-w-container-max mx-auto flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div>
            <span className="font-inter text-label-sm text-secondary uppercase tracking-widest font-semibold block mb-1">
              Curated Destination Catalog
            </span>
            <h1 className="font-epilogue text-headline-xl text-primary font-bold">
              Explore India's Top Circuits
            </h1>
            <p className="font-inter text-body-md text-on-surface-variant mt-2 max-w-xl">
              Browse defining destinations, choose your must-see highlights, and launch an optimized itinerary in one click.
            </p>
          </div>

          {/* Destination Switcher Tabs */}
          <div className="flex gap-2 bg-surface p-1.5 rounded-full border border-outline-variant/30 shadow-sm flex-wrap">
            {POPULAR_DESTINATIONS.map((dest, i) => (
              <button
                key={dest.id}
                onClick={() => handleSelectDestination(i)}
                className={`px-5 py-2 rounded-full font-inter text-label-sm font-semibold transition-all cursor-pointer ${
                  selectedDestIndex === i
                    ? 'bg-primary text-on-primary shadow-md'
                    : 'text-on-surface-variant hover:text-primary hover:bg-surface-container-low'
                }`}
              >
                {dest.name.split(' ')[0]}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Split View */}
      <div className="max-w-container-max mx-auto px-6 md:px-margin-desktop py-12">
        <div className="flex flex-col lg:flex-row gap-10 items-start">
          {/* Left Column: Visual Map Card */}
          <div className="w-full lg:w-1/2 flex flex-col gap-6 sticky top-28">
            <div className="relative h-[440px] rounded-3xl overflow-hidden shadow-xl border border-outline-variant/30 group">
              <div
                className="w-full h-full bg-cover bg-center transition-transform duration-700 group-hover:scale-105"
                style={{ backgroundImage: `url('${currentDest.image}')` }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-primary/90 via-primary/30 to-transparent" />

              <div className="absolute bottom-6 left-6 right-6 text-on-primary">
                <span className="font-inter text-label-sm uppercase tracking-widest bg-secondary px-3 py-1 rounded-full text-white font-semibold">
                  Featured Circuit
                </span>
                <h2 className="font-epilogue text-headline-lg font-bold mt-2 text-white">
                  {currentDest.name}
                </h2>
                <p className="font-inter text-body-md text-white/80 mt-1">
                  {currentDest.tagline}
                </p>
              </div>
            </div>

            {/* Quick stats / Plan action */}
            <div className="bg-surface-container-lowest p-6 rounded-2xl border border-outline-variant/30 shadow-sm flex items-center justify-between">
              <div>
                <span className="font-inter text-label-sm text-on-surface-variant uppercase tracking-wider block font-semibold">
                  Selected Places
                </span>
                <p className="font-epilogue text-headline-md text-primary font-bold mt-0.5">
                  {selectedPlaces.length} / 5 Selected
                </p>
              </div>
              <button
                onClick={handlePlanThisCircuit}
                className="bg-secondary text-on-secondary font-inter text-label-md font-semibold px-6 py-3.5 rounded-full shadow-md hover:bg-secondary-container hover:text-on-secondary-container transition-all flex items-center gap-2 cursor-pointer"
              >
                <span>Plan This Route</span>
                <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
              </button>
            </div>
          </div>

          {/* Right Column: Place Cards List */}
          <div className="w-full lg:w-1/2 flex flex-col gap-6">
            <div className="flex items-center justify-between">
              <h3 className="font-epilogue text-headline-md text-primary font-bold">
                Defining Highlights
              </h3>
              {/* Category Filter Pills */}
              <div className="flex gap-1.5 text-xs">
                {['all', 'beach', 'fort', 'waterfall', 'nature', 'temple'].map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setFilterCategory(cat)}
                    className={`px-3 py-1.5 rounded-full font-inter font-medium capitalize transition-all cursor-pointer ${
                      filterCategory === cat
                        ? 'bg-secondary/15 text-secondary border border-secondary/30 font-semibold'
                        : 'bg-surface-container-low text-on-surface-variant hover:text-primary'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Selected Chips Bar */}
            {selectedPlaces.length > 0 && (
              <div className="flex items-center justify-between p-3.5 rounded-xl bg-surface-container-low border border-outline-variant/30">
                <div className="flex flex-wrap gap-2">
                  {selectedPlaces.map((p) => (
                    <span
                      key={p.id}
                      className="inline-flex items-center gap-1.5 bg-surface px-3 py-1 rounded-full text-xs font-semibold text-primary shadow-sm"
                    >
                      <span>{p.name}</span>
                      <button
                        onClick={() => removePlace(p.id)}
                        className="hover:text-error transition-colors"
                      >
                        <span className="material-symbols-outlined text-[14px]">close</span>
                      </button>
                    </span>
                  ))}
                </div>
                <button
                  onClick={clearPlaces}
                  className="font-inter text-label-sm text-secondary hover:underline cursor-pointer ml-3 shrink-0"
                >
                  Clear
                </button>
              </div>
            )}

            {/* Place Cards */}
            <div className="space-y-6">
              {filteredPlaces.map((place) => {
                const selected = isPlaceSelected(place.id);
                return (
                  <div
                    key={place.id}
                    className={`rounded-2xl overflow-hidden transition-all duration-300 border ${
                      selected
                        ? 'bg-primary text-on-primary border-primary shadow-lg'
                        : 'bg-surface-container-lowest border-outline-variant/30 hover:shadow-md hover:border-outline-variant'
                    }`}
                  >
                    {place.image && (
                      <div className="relative h-44 overflow-hidden">
                        <div
                          className="w-full h-full bg-cover bg-center transition-transform duration-700 hover:scale-105"
                          style={{ backgroundImage: `url('${place.image}')` }}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                        <div className="absolute top-3 left-3 bg-surface/95 backdrop-blur-sm px-2.5 py-1 rounded-full flex items-center gap-1 shadow-sm">
                          <span className="material-symbols-outlined text-amber-500 text-[14px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                            star
                          </span>
                          <span className="font-inter text-label-sm text-on-surface font-semibold">
                            {place.rating}
                          </span>
                        </div>
                      </div>
                    )}

                    <div className="p-5 flex flex-col gap-2">
                      <div className="flex items-start justify-between">
                        <div>
                          <h4 className={`font-epilogue text-headline-md font-bold ${selected ? 'text-white' : 'text-primary'}`}>
                            {place.name}
                          </h4>
                          <span className={`font-inter text-label-sm uppercase tracking-widest font-semibold ${selected ? 'text-secondary-fixed-dim' : 'text-on-surface-variant'}`}>
                            {place.category}
                          </span>
                        </div>

                        <button
                          onClick={() => handleTogglePlace(place)}
                          className={`w-10 h-10 rounded-full flex items-center justify-center transition-all cursor-pointer shadow-sm ${
                            selected
                              ? 'bg-secondary text-white'
                              : 'bg-surface-container-low text-primary hover:bg-secondary hover:text-white'
                          }`}
                        >
                          <span className="material-symbols-outlined text-[20px]">
                            {selected ? 'check' : 'add'}
                          </span>
                        </button>
                      </div>

                      <p className={`font-inter text-body-md line-clamp-2 leading-relaxed ${selected ? 'text-white/80' : 'text-on-surface-variant'}`}>
                        {place.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <Footer />
    </div>
  );
}
