import { create } from "zustand";
import { apiRequest } from "../../utils/apiRequests";

export const useProfessorDashboardStore = create((set, get) => ({
  // State
  loading: false,
  error: null,
  stats: {
    users: 0,
    problems: 0,
    submissions: 0,
    competitions: 0,
  },
  growth: {
    users: 0,
    problems: 0,
    submissions: 0,
    competitions: 0,
  },
  activeChart: "weekly",
  chartData: {
    weekly: null,
    monthly: null,
    yearly: null,
  },
  problemDistribution: null,
  submissionsByType: null,
  // --- REMOVED: cachedData ---
  // --- REMOVED: lastFetch ---

  // Actions
  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),
  setStats: (stats) => set({ stats }),
  setGrowth: (growth) => set({ growth }),
  setActiveChart: (activeChart) => set({ activeChart }),
  setChartData: (chartData) => set({ chartData }),
  setProblemDistribution: (problemDistribution) => set({ problemDistribution }),
  setSubmissionsByType: (submissionsByType) => set({ submissionsByType }),

  // Fetch dashboard data without caching
  fetchDashboardData: async (forceRefresh = false) => {
    const state = get();
    
    // --- REMOVED: Cache check logic ---
    
    set({ loading: true, error: null });
    
    try {
      const data = await apiRequest('/api/professor/dashboard/stats', {}, 'get');
      
      set({
        stats: {
          users: data.users,
          problems: data.problems,
          submissions: data.submissions,
          competitions: data.competitions
        },
        growth: data.growth,
        chartData: data.charts,
        problemDistribution: data.problemDistribution,
        submissionsByType: data.submissionsByType,
        // --- REMOVED: cachedData: data, lastFetch: Date.now() ---
        loading: false,
        error: null
      });
      
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
      let errorMessage = "Failed to load dashboard data. Please try again later.";
      
      if (error.response) {
        if (error.response.status === 403) {
          errorMessage = "You don't have permission to access the professor dashboard.";
        } else if (error.response.status === 401) {
          errorMessage = "You need to log in to access the professor dashboard.";
        }
        
        if (error.response.data && error.response.data.message) {
          errorMessage = error.response.data.message;
        }
      }
      
      set({ 
        error: errorMessage,
        loading: false 
      });
    }
  },

  // --- REMOVED: clearCache action ---

  // Reset store
  reset: () => set({
    loading: false,
    error: null,
    stats: { 
      users: 0, 
      problems: 0, 
      submissions: 0, 
      competitions: 0 
    },
    growth: { 
      users: 0, 
      problems: 0, 
      submissions: 0, 
      competitions: 0 
    },
    activeChart: "weekly",
    chartData: { weekly: null, monthly: null, yearly: null },
    problemDistribution: null,
    submissionsByType: null,
    // --- REMOVED: cachedData: null ---
    // --- REMOVED: lastFetch: null ---
  }),
}));