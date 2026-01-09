import { create } from "zustand";

export const useSeasonStore = create((set) => ({
  seasons: [],
  pagination: {},
  filters: { search: "", statuses: [] },
  rowsPerPage: 10,
  sortBy: { id: 'starts_at', desc: true },
  loading: false,
  error: null,

  setSeasons: (seasons) => set({ seasons }),
  setPagination: (pagination) => set({ pagination }),
  setFilters: (filters) => set({ filters }),
  setRowsPerPage: (rowsPerPage) => set({ rowsPerPage }),
  setSortBy: (sortBy) => set({ sortBy }),
  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),
  reset: () =>
    set({
      seasons: [],
      pagination: {},
      filters: { search: "", statuses: [] },
      rowsPerPage: 10,
      sortBy: { id: 'starts_at', desc: true },
      loading: false,
      error: null,
    }),
}));


