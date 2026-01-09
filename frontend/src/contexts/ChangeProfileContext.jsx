import React, { createContext, useState, useEffect, useContext, useCallback } from "react";
import { useAuth } from "./AuthContext";
import { apiRequest } from "../utils/apiRequests";

const ChangeProfileContext = createContext({
  profileData: null,
  isLoadingProfile: true,
  refreshProfile: () => {},
  clearProfile: () => {},
});

export const useProfile = () => {
  const context = useContext(ChangeProfileContext);
  if (!context) {
    // Updated error message for clarity
    throw new Error('useProfile must be used within a ChangeProfileProvider');
  }
  return context;
};

// --- RENAME THIS COMPONENT ---
export const ChangeProfileProvider = ({ children }) => {
  // 1. Added userRole to destructuring
  const { token, userId, userRole, logout } = useAuth();
  const [profileData, setProfileData] = useState(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  const [hasFetchedProfile, setHasFetchedProfile] = useState(false);

  const fetchProfileData = useCallback(async () => {
    // 2. Check for userRole as well
    if (!token || !userId || !userRole) {
      setIsLoadingProfile(false);
      return;
    }

    // Only proceed for admin or professor roles (since they share this topbar logic)
    if (userRole !== 'admin' && userRole !== 'professor') {
        setIsLoadingProfile(false);
        return;
    }

    try {
      const headers = { headers: { Authorization: `Bearer ${token}` } };
      
      // 3. Dynamic Endpoint based on Role
      const endpoint = `/api/${userRole}/profile`;
      
      const res = await apiRequest(endpoint, {}, 'get', headers);
      
      if (res?.status === 'error') {
        console.error('Profile API error:', res.message);
        setHasFetchedProfile(true);
        setIsLoadingProfile(false);
        return;
      }
      
      // 4. Map the response from ProfileController (which returns data wrapped in 'data')
      const user = res?.data || res;
      const profile = user.profile || {};
      
      const profileDataToStore = {
        id: user.id,
        user_id: user.id,
        username: profile.username || user.username,
        firstName: profile.first_name,
        lastName: profile.last_name,
        email: user.email,
        role: user.role,
        avatar: profile.avatar, // Keep raw path here
        university: profile.university,
        // Helper for display name
        displayName: `${profile.first_name} ${profile.last_name}`,
      };
      
      setProfileData(profileDataToStore);
      setHasFetchedProfile(true);
    } catch (err) {
      console.error('Failed to fetch profile data:', err);
      
      if (err?.status === 401) {
        console.log('User not authenticated, clearing profile data');
        setProfileData(null);
      }
      
      setHasFetchedProfile(true);
    } finally {
      setIsLoadingProfile(false);
    }
  }, [token, userId, userRole]);

  // 5. Exposed function to manually reload data
  const refreshProfile = useCallback(() => {
    setHasFetchedProfile(false);
    setIsLoadingProfile(true);
    fetchProfileData();
  }, [fetchProfileData]);

  const clearProfile = useCallback(() => {
    setProfileData(null);
    setIsLoadingProfile(true);
    setHasFetchedProfile(false);
  }, []);

  // Fetch profile data when token, userId, or role changes
  useEffect(() => {
    if (token && userId && userRole && !hasFetchedProfile) {
      fetchProfileData();
    } else if (!token || !userId) {
      clearProfile();
    }
  }, [token, userId, userRole, hasFetchedProfile, fetchProfileData, clearProfile]);

  useEffect(() => {
    if (!token) {
      clearProfile();
    }
  }, [token, clearProfile]);

  const contextValue = {
    profileData,
    isLoadingProfile,
    refreshProfile, // Used by ChangeProfile.jsx
    fetchProfile: refreshProfile, // Alias in case other components use 'fetchProfile'
    clearProfile,
  };

  return (
    <ChangeProfileContext.Provider value={contextValue}>
      {children}
    </ChangeProfileContext.Provider>
  );
};

export default ChangeProfileContext;