import { create } from "zustand";

export const useRankStore = create((set) => ({
  ranks: [],
  filters: { search: "", sortBy: null, sortDirection: "asc" },
  sortBy: null,
  // --- REMOVED: cachedRanks: {}, ---

  // actions
  setRanks: (ranks) => set({ ranks }),
  setFilters: (filters) => set({ filters }),
  setSortBy: (sortBy) => set({ sortBy }),
  // --- REMOVED: setCachedRanks action ---
  reset: () =>
    set({
      ranks: [],
      filters: { search: "", sortBy: null, sortDirection: "asc" },
      sortBy: null,
      // --- REMOVED: cachedRanks: {}, ---
    }),
}));