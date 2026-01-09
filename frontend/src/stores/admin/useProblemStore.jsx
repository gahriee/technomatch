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
    total_active: 0,
    total_archived: 0,
    total_easy: 0,
    total_medium: 0,
    total_hard: 0,
  },
  filters: { 
    search: "", 
    difficulty: "", 
    status: "" 
  },
  rowsPerPage: 10,
  sortBy: null,

  setProblems: (problems) => set({ problems }),
  setPagination: (pagination) => set({ pagination }),

  setStats: (stats) => set((state) => ({ 
    stats: typeof stats === 'function' ? stats(state.stats) : stats 
  })),

  setFilters: (filters) => set({ filters }),
  setRowsPerPage: (rowsPerPage) => set({ rowsPerPage }),
  setSortBy: (sortBy) => set({ sortBy }),

  reset: () =>
    set({
      problems: [],
      pagination: {
        current_page: 1,
        total_pages: 1,
        total: 0
      },
      stats: {
        total_problems: 0,
        total_active: 0,
        total_archived: 0,
        total_easy: 0,
        total_medium: 0,
        total_hard: 0,
      },
      filters: { search: "", difficulty: "", status: "" },
      rowsPerPage: 10,
      sortBy: null,
    }),
}));