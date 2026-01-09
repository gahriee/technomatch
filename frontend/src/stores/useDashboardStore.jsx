import { create } from "zustand";

export const useDashboardStore = create((set) => ({
  loading: false,
  error: null,
  stats: {
    users: 0,
    problems: 0,
    submissions: 0,
    seasons: 0,
  },
  growth: {
    users: 0,
    problems: 0,
    submissions: 0,
    seasons: 0,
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
  reset: () =>
    set({
      loading: false,
      error: null,
      stats: { users: 0, problems: 0, submissions: 0, seasons: 0 },
      growth: { users: 0, problems: 0, submissions: 0, seasons: 0 },
      activeChart: "weekly",
      chartData: { weekly: null, monthly: null, yearly: null },
      problemDistribution: null,
      submissionsByType: null,
      recentActivities: [],
    }),
}));


