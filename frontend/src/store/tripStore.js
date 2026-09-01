import { create } from 'zustand';
const useTripStore = create((set) => ({
  // Places (from Part 1)
  selectedPlaces: [],
  addPlace: (place) => set((state) => {
    if (state.selectedPlaces.length >= 5) return state;
    if (state.selectedPlaces.some((p) => p.id === place.id)) return state;
    return { selectedPlaces: [...state.selectedPlaces, place] };
  }),


  removePlace: (id) => set((state) => ({
    selectedPlaces: state.selectedPlaces.filter((p) => p.id !== id),
  })),

  clearPlaces: () => set({ selectedPlaces: [] }),
  // Route (from Part 2)
  route: null,
  setRoute: (route) => set({ route }),
  // Stays (from Part 2)

  recommendedStays: [],
  setRecommendedStays: (recommendedStays) => set({ recommendedStays }),
  selectedStay: null,
  setSelectedStay: (selectedStay) => set({ selectedStay }),
  exploredNearbyStayKeys: [],
  setExploredNearbyStayKey: (stayKey) => set((state) => ({
    exploredNearbyStayKeys: state.exploredNearbyStayKeys.includes(stayKey)
      ? state.exploredNearbyStayKeys
      : [...state.exploredNearbyStayKeys, stayKey],
  })),

  // Nearby POIs (from Part 2)
  nearbyPois: [],
  setNearbyPois: (nearbyPois) => set({ nearbyPois }),

  // Itinerary (Part 3)
  itinerary: [],
  setItinerary: (itinerary) => set({ itinerary }),

  // Trip settings (Part 3)
  numDays: 3,
  setNumDays: (numDays) => set({ numDays }),
  numPeople: 2,
  setNumPeople: (numPeople) => set({ numPeople }),
  budgetPref: 'moderate',
  setBudgetPref: (budgetPref) => set({ budgetPref }),


  // Transport (Part 3)
  originCity: '',
  setOriginCity: (originCity) => set({ originCity }),
  transportOptions: [],
  setTransportOptions: (transportOptions) => set({ transportOptions }),

  // Rentals (Part 3)
  rentalOptions: [],
  setRentalOptions: (rentalOptions) => set({ rentalOptions }),
  
  // Budget (Part 3)
  budgetBreakdown: null,
  setBudgetBreakdown: (budgetBreakdown) => set({ budgetBreakdown }),
}));
export default useTripStore;