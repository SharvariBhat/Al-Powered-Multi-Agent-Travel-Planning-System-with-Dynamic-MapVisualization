// Stores map-related state — destination, bbox, Leaflet map instance

import { create } from 'zustand';

const useMapStore = create((set) => ({
  map: null,              // Leaflet map instance
  destination: null,      // Selected destination object
  bbox: null,             // Bounding box of destination

  setMap: (map) => set({ map }),

  setDestination: (dest) =>
    set({
      destination: dest,
      bbox: dest?.bbox || null,
    }),

  clearDestination: () =>
    set({
      destination: null,
      bbox: null,
    }),
}));

export default useMapStore;