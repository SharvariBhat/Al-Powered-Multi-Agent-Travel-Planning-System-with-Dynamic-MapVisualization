// Stores trip planning state — selected places, route, stays, etc.

import { create } from 'zustand';

const useTripStore = create((set) => ({
  // Places the user picked (chips) — max 5
  selectedPlaces: [],

  addPlace: (place) =>
    set((state) => {
      if (state.selectedPlaces.length >= 5) {
        return state;
      }

      if (
        state.selectedPlaces.some(
          (p) => p.id === place.id
        )
      ) {
        return state;
      }

      return {
        selectedPlaces: [
          ...state.selectedPlaces,
          place,
        ],
      };
    }),

  removePlace: (id) =>
    set((state) => ({
      selectedPlaces:
        state.selectedPlaces.filter(
          (p) => p.id !== id
        ),
    })),

  clearPlaces: () =>
    set({
      selectedPlaces: [],
    }),
}));

export default useTripStore;