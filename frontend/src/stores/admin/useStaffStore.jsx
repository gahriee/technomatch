import { create } from "zustand";

export const useStaffStore = create((set) => ({
  users: [],
  pagination: {},
  demographics: {
    total_users: 0,
    total_admins: 0,
    total_professors: 0,
    total_active: 0,
    total_archived: 0,
  },
  filters: { search: "", roles: [], statuses: [] },
  rowsPerPage: 10,
  sortBy: null,
  cachedUsers: {},

  // actions
  setUsers: (users) => set({ users }),
  setPagination: (pagination) => set({ pagination }),
  setDemographics: (demographics) =>
    set((state) => ({
      demographics:
        typeof demographics === "function"
          ? demographics(state.demographics)
          : demographics,
    })),
  setFilters: (filters) => set({ filters }),
  setRowsPerPage: (rowsPerPage) => set({ rowsPerPage }),
  setSortBy: (sortBy) => set({ sortBy }),
  setCachedUsers: (cachedUsers) =>
    set((state) => ({
      cachedUsers:
        typeof cachedUsers === "function"
          ? cachedUsers(state.cachedUsers)
          : cachedUsers,
    })),
  reset: () =>
    set({
      users: [],
      pagination: {},
      demographics: {
        total_users: 0,
        total_admins: 0,
        total_professors: 0,
        total_active: 0,
        total_archived: 0,
      },
      filters: { search: "", roles: [], statuses: [] },
      rowsPerPage: 10,
      sortBy: null,
      cachedUsers: {},
    }),
}));
