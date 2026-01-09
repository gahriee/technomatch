import { create } from "zustand";

export const useCompetitionStore = create((set) => ({
  competitions: [],
  pagination: {},
  loading: false,
  error: null,
  filters: { search: "", status: "" },
  rowsPerPage: 12,

  setCompetitions: (competitions) => set({ competitions }),
  setPagination: (pagination) => set({ pagination }),
  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),
  
  setFilters: (filters) => set((state) => ({ 
    filters: { ...state.filters, ...filters } 
  })),

  reset: () => set({
    competitions: [],
    pagination: {},
    loading: false,
    error: null,
    filters: { search: "", status: "" },
    rowsPerPage: 12,
  }),
}));