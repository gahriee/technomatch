import React, { createContext, useState, useContext, useCallback, useEffect, useRef, useMemo } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "./AuthContext";
import { apiRequest } from "../utils/apiRequests";
import { getApiUrl } from "../config/api";
import { useBeforeUnload } from "react-use";
import { getEcho } from "../utils/echo";

const MatchContext = createContext({
  isInQueue: false,
  queuePosition: null,
  queueStartTime: null,
  averageWaitTime: 45,
  showModal: false,
  activeMatch: null,
  isLoading: false,
  error: null,
  joinQueue: () => {},
  leaveQueue: () => {},
  showMatchModal: () => {},
  hideMatchModal: () => {},
  refreshQueueStatus: () => {},
  getElapsedTime: () => {},
  formatTime: () => {},
});

export const useMatch = () => {
  const context = useContext(MatchContext);
  if (!context) throw new Error("useMatch must be used within a MatchProvider");
  return context;
};

export const MatchProvider = ({ children, showMatchSummary = () => {} }) => {
  const { token, userId } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  
  const [isInQueue, setIsInQueue] = useState(false);
  const [queuePosition, setQueuePosition] = useState(null);
  const [queueStartTime, setQueueStartTime] = useState(null);
  const [averageWaitTime, setAverageWaitTime] = useState(45);
  const [showModal, setShowModal] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [activeMatch, setActiveMatch] = useState(null);
  const [isNavigating, setIsNavigating] = useState(false);
  const [matchSummaryShown, setMatchSummaryShown] = useState(new Set());
  
  const lastActionTimeRef = useRef(0);
  const navigationQueueRef = useRef([]);
  const isProcessingNavigationRef = useRef(false);

  const getElapsedTime = useCallback(() => {
    if (!queueStartTime) return 0;
    return Math.floor((Date.now() - queueStartTime.getTime()) / 1000);
  }, [queueStartTime]);

  const formatTime = useCallback((seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  }, []);

  const safeNavigate = useCallback((path, delay = 0) => {
    if (isNavigating || isProcessingNavigationRef.current) {
      navigationQueueRef.current.push({ path, delay });
      return;
    }
    const performNavigation = () => {
      setIsNavigating(true);
      isProcessingNavigationRef.current = true;
      navigate(path);
      setIsNavigating(false);
      isProcessingNavigationRef.current = false;
      const nextNav = navigationQueueRef.current.shift();
      if (nextNav) safeNavigate(nextNav.path, 0);
    };
    performNavigation();
  }, [navigate, isNavigating]);

  const refreshQueueStatus = useCallback(async () => {
    if (!token) return null;
    try {
      const response = await apiRequest("/api/student/quick-match/queue/status", {}, "get", { headers: { Authorization: `Bearer ${token}` } });
      if (response?.status === "success") {
        const { in_queue, queue_joined_at, queue_position, active_match } = response.data;
        setIsInQueue(!!in_queue);
        if (in_queue) {
          if (queue_joined_at) setQueueStartTime(new Date(queue_joined_at));
          setQueuePosition(queue_position || 1);
        } else {
          setQueueStartTime(null);
          setQueuePosition(null);
        }
        if (active_match) {
          setActiveMatch(active_match);
          setShowModal(false);
          setIsInQueue(false);
        } else {
          setActiveMatch(null);
          if (in_queue) setShowModal(true);
        }
        return response.data;
      }
    } catch (err) {
      return null;
    }
  }, [token, showModal]);

  const checkLobbyStatusAndNavigate = useCallback(async (lobbyId) => {
    if (!lobbyId || !token || !userId || isNavigating || isProcessingNavigationRef.current) return;
    try {
      const response = await apiRequest(`/api/student/ranked/lobbies/${lobbyId}/status`, {}, 'get', { headers: { Authorization: `Bearer ${token}` } });
      if (response?.data) {
        const { status, players } = response.data;
        const currentPath = location.pathname;
        const currentUser = players?.find(p => p.user_id === userId);
        const currentUserFinished = currentUser?.finished_at !== null;
        let targetPath = null;

        if (status === 'started') {
          targetPath = currentUserFinished ? '/post-match' : `/ranked/match/${lobbyId}`;
        } else if (status === 'finished') {
          const bothFinished = players?.every(p => p.finished_at !== null);
          if (bothFinished && !matchSummaryShown.has(lobbyId) && !isProcessingNavigationRef.current) {
            const opponent = players?.find(p => p.user_id !== userId);
            let result = 'draw';
            if (currentUser && opponent) {
              if (currentUser.total_score > opponent.total_score) result = 'win';
              else if (currentUser.total_score < opponent.total_score) result = 'loss';
            }
            showMatchSummary({
              result,
              playerName: currentUser?.username || 'You',
              playerScore: currentUser?.total_score || 0,
              playerRank: currentUser?.rank_title || currentUser?.rank || 'Unranked',
              opponentName: opponent?.username || 'Opponent',
              opponentScore: opponent?.total_score || 0,
              opponentRank: opponent?.rank_title || opponent?.rank || 'Unranked',
              pointsChange: currentUser?.points_change || 0,
              additionalInfo: result === 'win' ? 'Great job! You won!' : result === 'loss' ? 'Better luck next time!' : 'Close match!'
            });
            setMatchSummaryShown(prev => new Set(prev).add(lobbyId));
            return;
          }
          targetPath = '/dashboard';
        } else if (['waiting', 'pending'].includes(status)) {
          targetPath = currentUserFinished ? '/post-match' : '/ranked-lobby';
        }

        if (targetPath && targetPath !== currentPath) {
          if (targetPath === '/dashboard' && currentPath === '/dashboard') return;
          safeNavigate(targetPath);
        }
      }
    } catch (error) {}
  }, [token, userId, location.pathname, safeNavigate, showMatchSummary, matchSummaryShown, isNavigating]);

  const joinQueue = useCallback(async () => {
    if (!token) { setError("Authentication required"); return false; }
    const now = Date.now();
    if (now - lastActionTimeRef.current < 2000) return false;
    setIsLoading(true); setError(null); lastActionTimeRef.current = now;

    try {
      const response = await apiRequest("/api/student/quick-match/queue/join", {}, "post", { headers: { Authorization: `Bearer ${token}` } });
      if (response?.status === "success") {
        setIsInQueue(true); setQueueStartTime(new Date()); setQueuePosition(1); setShowModal(true); setIsLoading(false);
        return true;
      }
      throw new Error(response?.message || "Failed to join queue");
    } catch (err) {
      if (err?.status === 400 && /already/i.test(err?.message)) {
        setIsInQueue(true); setShowModal(true); setIsLoading(false); return true;
      }
      try {
        const statusData = await refreshQueueStatus();
        if (statusData?.in_queue) {
          setIsInQueue(true); setShowModal(true); setIsLoading(false); setError(null); return true;
        }
      } catch {}
      setError(err?.message || "Failed to join queue"); setIsLoading(false); return false;
    }
  }, [token, refreshQueueStatus]);

  const leaveQueue = useCallback(async () => {
    if (!token) return false;
    const now = Date.now();
    if (now - lastActionTimeRef.current < 2000) return false;
    setIsLoading(true); setError(null); lastActionTimeRef.current = now;

    try {
      const response = await apiRequest("/api/student/quick-match/queue/leave", {}, "delete", { headers: { Authorization: `Bearer ${token}` } });
      if (response?.status === "success") {
        setIsInQueue(false); setQueuePosition(null); setQueueStartTime(null); setShowModal(false); setIsLoading(false);
        return true;
      }
      throw new Error(response?.message || "Failed to leave queue");
    } catch (err) {
      if (err?.status === 400 && /not in/i.test(err?.message)) {
        setIsInQueue(false); setQueuePosition(null); setQueueStartTime(null); setShowModal(false); setIsLoading(false); return true;
      }
      try {
        const statusData = await refreshQueueStatus();
        if (statusData && !statusData.in_queue) {
          setIsInQueue(false); setQueuePosition(null); setQueueStartTime(null); setShowModal(false); setIsLoading(false); return true;
        }
      } catch {}
      setError(err?.message || "Failed to leave queue"); setIsLoading(false); return false;
    }
  }, [token, refreshQueueStatus]);

  const triggerStatusCheck = useCallback(async (lobbyId) => {
    if (lobbyId && !isNavigating) await checkLobbyStatusAndNavigate(lobbyId);
  }, [checkLobbyStatusAndNavigate, isNavigating]);

  const triggerQueueStatusRefresh = useCallback(async () => {
    if (!isNavigating) await refreshQueueStatus();
  }, [refreshQueueStatus, isNavigating]);

  const triggerMatchFinishedCheck = useCallback(async (lobbyId) => {
    if (lobbyId && !isNavigating) await checkLobbyStatusAndNavigate(lobbyId);
  }, [checkLobbyStatusAndNavigate, isNavigating]);

  useEffect(() => {
    const currentPath = location.pathname;
    if (activeMatch && ['match_request', 'lobby'].includes(activeMatch.type)) {
      const isOnMatchPage = currentPath.startsWith('/ranked/') || currentPath === '/post-match';
      if (showModal) { setShowModal(false); setIsInQueue(false); }
      
      if (!isOnMatchPage && !isNavigating) {
        if (activeMatch.type === 'lobby' && activeMatch.id) {
          checkLobbyStatusAndNavigate(activeMatch.id);
        } else if (activeMatch.type === 'match_request') {
          const { current_player, other_player, lobby_id, id } = activeMatch;
          if (current_player?.response === 'accepted' && other_player?.response === 'accepted') {
            safeNavigate(`/ranked/match/${lobby_id || id}`);
          } else {
            safeNavigate('/ranked-lobby');
          }
        }
      }
    }

    if (currentPath.startsWith('/ranked/')) {
      const lobbyId = activeMatch?.type === 'match_request' ? (activeMatch.lobby_id || activeMatch.id) : activeMatch?.id || (currentPath.startsWith('/ranked/match/') ? currentPath.split('/')[3] : null);
      if (lobbyId && !isNavigating) checkLobbyStatusAndNavigate(lobbyId);
      return;
    }
    if (!activeMatch && ['/ranked-lobby', '/post-match'].includes(currentPath) && !isNavigating) {
      safeNavigate('/dashboard', 0);
    }
  }, [activeMatch, safeNavigate, location.pathname, checkLobbyStatusAndNavigate, isNavigating, showModal]);

  useEffect(() => {
    return () => {
      navigationQueueRef.current = [];
      isProcessingNavigationRef.current = false;
    };
  }, []);

  useEffect(() => { if (token) refreshQueueStatus(); }, [token, refreshQueueStatus]);

  useEffect(() => {
    if (!token || !userId) return;
    try {
      const echo = getEcho(token);
      if (!echo) return;
      const channel = echo.channel(`user-matches.${userId}`);
      const events = ['.match-found', '.match-cancelled', '.match-expired', '.match-finished'];
      const unsubs = events.map(event => channel.listen(event, refreshQueueStatus));
      return () => unsubs.forEach(unsub => { try { unsub(); } catch {} });
    } catch {}
  }, [token, userId, refreshQueueStatus]);

  const beaconLeaveQueue = useCallback(() => {
    if (!isInQueue || !token) return;
    try {
      fetch(getApiUrl("/api/student/quick-match/queue/leave"), {
        method: "DELETE", headers: { Authorization: `Bearer ${token}` }, keepalive: true,
      }).catch(() => {});
    } catch {}
  }, [isInQueue, token]);

  useBeforeUnload(() => beaconLeaveQueue());

  const contextValue = useMemo(() => ({
    isInQueue, queuePosition, queueStartTime, averageWaitTime, showModal, isLoading, error, activeMatch,
    getElapsedTime, formatTime, joinQueue, leaveQueue,
    showMatchModal: () => setShowModal(true), hideMatchModal: () => setShowModal(false),
    refreshQueueStatus, triggerStatusCheck, triggerQueueStatusRefresh, triggerMatchFinishedCheck,
  }), [isInQueue, queuePosition, queueStartTime, showModal, isLoading, error, activeMatch, getElapsedTime, formatTime, joinQueue, leaveQueue, refreshQueueStatus, triggerStatusCheck, triggerQueueStatusRefresh, triggerMatchFinishedCheck]);

  return <MatchContext.Provider value={contextValue}>{children}</MatchContext.Provider>;
};

export default MatchContext;