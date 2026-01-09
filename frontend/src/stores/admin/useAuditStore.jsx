import { create } from "zustand";

export const useAuditStore = create((set) => ({
  logs: [],
  pagination: {},
  filters: {
    search: "",
    roles: [],
    actions: [],
    entities: [],
  },
  rowsPerPage: 10,
  sortBy: null,

  // actions
  setLogs: (logs) => set({ logs }),
  setPagination: (pagination) => set({ pagination }),
  setFilters: (filters) => set({ filters }),
  // --- REMOVED: setRowsPerPage: (rowsPerPage) => set({ rowsPerPage }), ---
  setSortBy: (sortBy) => set({ sortBy }),
  reset: () =>
    set({
      logs: [],
      pagination: {},
      filters: {
        search: "",
        roles: [],
        actions: [],
        entities: [],
      },
      rowsPerPage: 10,
      sortBy: null,
    }),
}));