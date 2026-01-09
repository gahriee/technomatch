import { create } from "zustand";
import { apiRequest } from "../../utils/apiRequests";

export const useLeaderboardStore = create((set, get) => ({
  leaderboardData: [],
  pagination: {
    current_page: 1,
    total_pages: 1,
    total: 0,
    per_page: 10,
    has_more_pages: false
  },
  loading: false,
  error: null,
  availableRanks: [],
  availableLanguages: [],
  selectedRank: 'overall',
  selectedLanguage: '',
  selectedWinRateFilter: 'ranked',
  searchQuery: '',
  selectedUser: null,
  userDetails: null,
  modalLoading: false,

  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),
  setLeaderboardData: (leaderboardData) => set({ leaderboardData }),
  setPagination: (pagination) => set({ pagination }),
  setAvailableRanks: (availableRanks) => set({ availableRanks }),
  setAvailableLanguages: (availableLanguages) => set({ availableLanguages }),
  setSelectedRank: (selectedRank) => set({ selectedRank }),
  setSelectedLanguage: (selectedLanguage) => set({ selectedLanguage }),
  setSelectedWinRateFilter: (selectedWinRateFilter) => set({ selectedWinRateFilter }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),
  setSelectedUser: (selectedUser) => set({ selectedUser }),
  setUserDetails: (userDetails) => set({ userDetails }),
  setModalLoading: (modalLoading) => set({ modalLoading }),

  fetchLeaderboardData: async (page = 1, forceRefresh = false) => {
    const state = get();
    
    set({ loading: true, error: null });
    
    try {
      const token = localStorage.getItem("token");
      const headers = { headers: { Authorization: `Bearer ${token}` } };
      const response = await apiRequest(
        '/api/professor/leaderboard',
        { 
          page, 
          per_page: 10, 
          rank: state.selectedRank, 
          language: state.selectedLanguage,
          win_rate_filter: state.selectedWinRateFilter,
          search: state.searchQuery 
        },
        'get',
        headers
      );
      
      const leaderboardData = response.leaderboard || [];
      const pagination = response.pagination || {
        current_page: 1,
        total_pages: 1,
        total: 0,
        per_page: 10,
        has_more_pages: false
      };

      set({
        leaderboardData,
        pagination,
        loading: false,
        error: null
      });

      if (response.available_ranks) {
        set({ availableRanks: response.available_ranks });
      }
      if (response.available_languages) {
        set({ availableLanguages: response.available_languages });
      }
    } catch (error) {
      console.error('Error fetching leaderboard data:', error);
      set({ 
        error: error?.message || "Failed to fetch leaderboard data",
        loading: false 
      });
    }
  },

  fetchAvailableRanks: async () => {
    try {
      const token = localStorage.getItem("token");
      const headers = { headers: { Authorization: `Bearer ${token}` } };
      const response = await apiRequest(
        '/api/professor/leaderboard/ranks',
        {},
        'get',
        headers
      );
      
      if (response.ranks) {
        set({ availableRanks: response.ranks });
      }
    } catch (error) {
      console.error('Error fetching available ranks:', error);
    }
  },

  fetchAvailableLanguages: async () => {
    try {
      const token = localStorage.getItem("token");
      const headers = { headers: { Authorization: `Bearer ${token}` } };
      const response = await apiRequest(
        '/api/professor/leaderboard/languages',
        {},
        'get',
        headers
      );
      
      if (response.languages) {
        set({ availableLanguages: response.languages });
      }
    } catch (error) {
      console.error('Error fetching available languages:', error);
    }
  },

  fetchUserDetails: async (userId) => {
    set({ modalLoading: true });
    
    try {
      const token = localStorage.getItem("token");
      const headers = { headers: { Authorization: `Bearer ${token}` } };
      const response = await apiRequest(
        `/api/professor/leaderboard/user/${userId}`,
        {},
        'get',
        headers
      );
      
      if (response.success) {
        set({ userDetails: response.user_details });
      }
    } catch (error) {
      console.error('Error fetching user details:', error);
    } finally {
      set({ modalLoading: false });
    }
  },

  handleUserClick: (userId) => {
    set({ selectedUser: userId });
    get().fetchUserDetails(userId);
  },

  closeModal: () => {
    set({ selectedUser: null, userDetails: null });
  },

  resetFilters: () => {
    set({ 
      searchQuery: '',
      selectedRank: 'overall',
      selectedLanguage: '',
      selectedWinRateFilter: 'ranked'
    });
    get().fetchLeaderboardData(1, true);
  },

  refresh: () => {
    const state = get();
    get().fetchLeaderboardData(state.pagination.current_page, true);
    get().fetchAvailableRanks();
    get().fetchAvailableLanguages();
  },

  reset: () => set({
    leaderboardData: [],
    pagination: {
      current_page: 1,
      total_pages: 1,
      total: 0,
      per_page: 10,
      has_more_pages: false
    },
    loading: false,
    error: null,
    availableRanks: [],
    availableLanguages: [],
    selectedRank: 'overall',
    selectedLanguage: '',
    selectedWinRateFilter: 'ranked',
    searchQuery: '',
    selectedUser: null,
    userDetails: null,
    modalLoading: false,
  }),
}));