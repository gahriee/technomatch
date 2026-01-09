import React, { createContext, useState, useEffect, useContext, useCallback } from "react";
import { useAuth } from "./AuthContext";
import { apiRequest } from "../utils/apiRequests";
import { getStorageUrl } from "../config/api";

const ProfileContext = createContext({
  profileData: null,
  isLoadingProfile: true,
  refreshProfile: () => {},
  clearProfile: () => {},
});

export const useProfile = () => {
  const context = useContext(ProfileContext);
  if (!context) {
    throw new Error('useProfile must be used within a ProfileProvider');
  }
  return context;
};

export const ProfileProvider = ({ children }) => {
  const { token, userId, logout } = useAuth();
  const [profileData, setProfileData] = useState(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  const [hasFetchedProfile, setHasFetchedProfile] = useState(false);

  const fetchProfileData = useCallback(async () => {
    if (!token || !userId) {
      setIsLoadingProfile(false);
      return;
    }

    try {
      const headers = { headers: { Authorization: `Bearer ${token}` } };
      const res = await apiRequest(`/api/user-profiles/profile`, {}, 'get', headers);
      
      if (res?.status === 'error') {
        console.error('Profile API error:', res.message);
        setHasFetchedProfile(true);
        setIsLoadingProfile(false);
        return;
      }
      
      const profile = res?.data || res;
      
      const profileDataToStore = {
        id: profile?.id || '',
        username: profile?.username || profile?.display_name || '',
        role: profile?.role || '',
        avatar: profile?.avatar || '',
        email: profile?.email || '',
        fullName: profile?.full_name || profile?.display_name || '',
        needsOnboarding: !profile?.username || !profile?.avatar,
      };
      
      setProfileData(profileDataToStore);
      setHasFetchedProfile(true);
    } catch (err) {
      console.error('Failed to fetch profile data:', err);
      
      // Handle authentication errors
      if (err?.status === 401) {
        console.log('User not authenticated, clearing profile data');
        setProfileData(null);
      }
      
      setHasFetchedProfile(true);
    } finally {
      setIsLoadingProfile(false);
    }
  }, [token, userId]);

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

  // Fetch profile data when token or userId changes
  useEffect(() => {
    if (token && userId && !hasFetchedProfile) {
      fetchProfileData();
    } else if (!token || !userId) {
      clearProfile();
    }
  }, [token, userId, hasFetchedProfile, fetchProfileData, clearProfile]);

  // Clear profile when user logs out
  useEffect(() => {
    if (!token) {
      clearProfile();
    }
  }, [token, clearProfile]);

  const contextValue = {
    profileData,
    isLoadingProfile,
    refreshProfile,
    clearProfile,
  };

  return (
    <ProfileContext.Provider value={contextValue}>
      {children}
    </ProfileContext.Provider>
  );
};

export default ProfileContext;
