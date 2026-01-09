import { create } from "zustand";

export const useNotificationStore = create((set) => ({
  notifications: [],
  
  // actions
  addNotification: (type, message) => {
    const id = Date.now() + Math.random();
    const notification = { id, type, message, timestamp: Date.now() };
    
    set((state) => ({
      notifications: [...state.notifications, notification]
    }));
    
    // Auto remove after 5 seconds
    setTimeout(() => {
      set((state) => ({
        notifications: state.notifications.filter(n => n.id !== id)
      }));
    }, 5000);
  },
  
  removeNotification: (id) => set((state) => ({
    notifications: state.notifications.filter(n => n.id !== id)
  })),
  
  clearNotifications: () => set({ notifications: [] }),
}));
