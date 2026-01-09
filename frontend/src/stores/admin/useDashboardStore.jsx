import { create } from "zustand";
import { apiRequest } from "../../utils/apiRequests";

export const useDashboardStore = create((set, get) => ({
  loading: false,
  error: null,
  stats: {
    users: 0,
    staff: 0,
    problems: 0,
    submissions: 0,
    ranks: 0,
    competitions: 0,
  },
  growth: {
    users: 0,
    staff: 0,
    problems: 0,
    submissions: 0,
    ranks: 0,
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
  recentActivities: [],
  // --- REMOVED: cachedData ---
  // --- REMOVED: lastFetch ---

  // actions
  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),
  setStats: (stats) => set({ stats }),
  setGrowth: (growth) => set({ growth }),
  setActiveChart: (activeChart) => set({ activeChart }),
  setChartData: (chartData) => set({ chartData }),
  setProblemDistribution: (problemDistribution) => set({ problemDistribution }),
  setSubmissionsByType: (submissionsByType) => set({ submissionsByType }),
  setRecentActivities: (recentActivities) => set({ recentActivities }),
  
  // Fetch dashboard data without caching logic
  fetchDashboardData: async (forceRefresh = false) => {
    // --- REMOVED: Cache check logic (forceRefresh, cachedData, lastFetch) ---
    
    set({ loading: true, error: null });
    
    try {
      const data = await apiRequest('/api/admin/dashboard/stats', {}, 'get');
      
      set({
        stats: {
          users: data.users,
          staff: data.staff,
          problems: data.problems,
          submissions: data.submissions,
          ranks: data.ranks,
          competitions: data.competitions
        },
        growth: data.growth,
        chartData: data.charts,
        problemDistribution: data.problemDistribution,
        submissionsByType: data.submissionsByType,
        recentActivities: data.recentActivities.items || [],
        // --- REMOVED: cachedData: data, lastFetch: Date.now() ---
        loading: false,
        error: null
      });
      
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
      let errorMessage = "Failed to load dashboard data. Please try again later.";
      
      if (error.response) {
        if (error.response.status === 403) {
          errorMessage = "You don't have permission to access the admin dashboard.";
        } else if (error.response.status === 401) {
          errorMessage = "You need to log in to access the admin dashboard.";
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
  
  reset: () =>
    set({
      loading: false,
      error: null,
      stats: { 
        users: 0, 
        staff: 0, 
        problems: 0, 
        submissions: 0, 
        ranks: 0, 
        competitions: 0 
      },
      growth: { 
        users: 0, 
        staff: 0, 
        problems: 0, 
        submissions: 0, 
        ranks: 0, 
        competitions: 0 
      },
      activeChart: "weekly",
      chartData: { weekly: null, monthly: null, yearly: null },
      problemDistribution: null,
      submissionsByType: null,
      recentActivities: [],
      // --- REMOVED: cachedData: null ---
      // --- REMOVED: lastFetch: null ---
    }),
}));