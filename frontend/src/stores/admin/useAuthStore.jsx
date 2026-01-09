import { create } from "zustand";
import { persist } from "zustand/middleware";

export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      token: localStorage.getItem("token") || null,
      userRole: localStorage.getItem("role") || null,
      username: localStorage.getItem("username") || null,
      userId: localStorage.getItem("user_id") || null,
      isAuthenticated: !!localStorage.getItem("token"),
      loading: false,
      error: null,

      // actions
      setUser: (user) => set({ user, isAuthenticated: !!user }),
      setToken: (token) => set({ token, isAuthenticated: !!token }),
      setUserRole: (userRole) => set({ userRole }),
      setUsername: (username) => set({ username }),
      setUserId: (userId) => set({ userId }),
      setLoading: (loading) => set({ loading }),
      setError: (error) => set({ error }),
      
      login: (userData) => {
        const { user, token, role, username, userId } = userData;
        set({ 
          user, 
          token, 
          userRole: role,
          username,
          userId,
          isAuthenticated: true,
          loading: false,
          error: null 
        });
        localStorage.setItem("token", token);
        localStorage.setItem("role", role);
        localStorage.setItem("username", username);
        localStorage.setItem("user_id", userId);
      },
      
      logout: () => {
        set({ 
          user: null, 
          token: null, 
          userRole: null,
          username: null,
          userId: null,
          isAuthenticated: false,
          loading: false,
          error: null 
        });
        localStorage.removeItem('token');
        localStorage.removeItem('role');
        localStorage.removeItem('username');
        localStorage.removeItem('user_id');
      },
      
      // Initialize from existing localStorage data
      initialize: () => {
        const token = localStorage.getItem("token");
        const role = localStorage.getItem("role");
        const username = localStorage.getItem("username");
        const userId = localStorage.getItem("user_id");
        
        console.log('AuthStore: Initializing with localStorage data:', { token, role, username, userId });
        
        if (token) {
          const newState = {
            token,
            userRole: role,
            username,
            userId,
            isAuthenticated: true,
            user: { username, role, id: userId }
          };
          
          set(newState);
          console.log('AuthStore: Initialized successfully with state:', newState);
        } else {
          console.log('AuthStore: No token found in localStorage');
        }
      },
      
      reset: () => set({
        user: null,
        token: null,
        userRole: null,
        username: null,
        userId: null,
        isAuthenticated: false,
        loading: false,
        error: null,
      }),
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({ 
        user: state.user, 
        token: state.token, 
        userRole: state.userRole,
        username: state.username,
        userId: state.userId,
        isAuthenticated: state.isAuthenticated 
      }),
    }
  )
);
