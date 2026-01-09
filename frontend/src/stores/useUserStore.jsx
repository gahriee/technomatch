import { create } from "zustand";

export const useUserStore = create((set) => ({
  users: [],
  pagination: {},
  demographics: {
    total_users: 0,
    total_students: 0,
    total_active: 0,
    total_archived: 0,
  },
  filters: { search: "", roles: [], statuses: [] },
  rowsPerPage: 10,
  sortBy: null,
  setUsers: (users) => set({ users }),
  setPagination: (pagination) => set({ pagination }),
  setDemographics: (demographics) => set((state) => ({ 
    demographics: typeof demographics === 'function' ? demographics(state.demographics) : demographics 
  })),
  setFilters: (filters) => set({ filters }),
  setRowsPerPage: (rowsPerPage) => set({ rowsPerPage }),
  setSortBy: (sortBy) => set({ sortBy }),
  reset: () =>
    set({
      users: [],
      pagination: {},
      demographics: {
        total_users: 0,
        total_students: 0,
        total_active: 0,
        total_archived: 0,
      },
      filters: { search: "", roles: [], statuses: [] },
      rowsPerPage: 10,
      sortBy: null,
    }),
}));