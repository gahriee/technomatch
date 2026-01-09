import { create } from "zustand";

export const useRankStore = create((set) => ({
  ranks: [],
  filters: { search: "", sortBy: null, sortDirection: "asc" },
  sortBy: null,
  cachedRanks: {},

  // actions
  setRanks: (ranks) => set({ ranks }),
  setFilters: (filters) => set({ filters }),
  setSortBy: (sortBy) => set({ sortBy }),
  setCachedRanks: (cachedRanks) => set((state) => ({ 
    cachedRanks: typeof cachedRanks === 'function' ? cachedRanks(state.cachedRanks) : cachedRanks 
  })),
  reset: () =>
    set({
      ranks: [],
      filters: { search: "", sortBy: null, sortDirection: "asc" },
      sortBy: null,
      cachedRanks: {},
    }),
}));
