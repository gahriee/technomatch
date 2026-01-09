import { create } from "zustand";

export const useProblemStore = create((set) => ({
  problems: [],
  pagination: {
    current_page: 1,
    total_pages: 1,
    total: 0
  },
  demographics: {
    total_problems: 0,
    total_easy: 0,
    total_medium: 0,
    total_hard: 0,
    total_active: 0,
    total_inactive: 0,
  },
  filters: { search: "", difficulties: [], statuses: [] },
  rowsPerPage: 10, // Hardcoded value
  sortBy: null,
  // --- REMOVED: cachedProblems ---

  // actions
  setProblems: (problems) => set({ problems }),
  setPagination: (pagination) => set({ pagination }),
  setDemographics: (demographics) => set((state) => ({ 
    demographics: typeof demographics === 'function' ? demographics(state.demographics) : demographics 
  })),
  setFilters: (filters) => set({ filters }),
  // --- REMOVED: setRowsPerPage ---
  setSortBy: (sortBy) => set({ sortBy }),
  // --- REMOVED: setCachedProblems ---
  reset: () =>
    set({
      problems: [],
      pagination: {
        current_page: 1,
        total_pages: 1,
        total: 0
      },
      demographics: {
        total_problems: 0,
        total_easy: 0,
        total_medium: 0,
        total_hard: 0,
        total_active: 0,
        total_inactive: 0,
      },
      filters: { search: "", difficulties: [], statuses: [] },
      rowsPerPage: 10,
      sortBy: null,
      // --- REMOVED: cachedProblems: {} ---
    }),
}));