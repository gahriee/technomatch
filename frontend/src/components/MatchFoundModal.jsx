import React, { useEffect, useMemo, useRef, useState } from "react";
import PropTypes from "prop-types";
import Echo from "laravel-echo";
import Pusher from "pusher-js";
import { FaCheck, FaTimes, FaClock } from "react-icons/fa";
import { useMatch } from "../contexts/MatchContext";
import { useAuth } from "../contexts/AuthContext";
import { apiRequest } from "../utils/apiRequests";
import { getStorageUrl, getApiUrl } from "../config/api";
import styles from "./MatchFoundModal.module.scss";

// Make Pusher available globally for Laravel Echo
window.Pusher = Pusher;

const DEFAULT_COUNTDOWN = 10; // seconds

const MatchFoundModal = () => {
  const { token, user } = useAuth();
  const { showModal, refreshQueueStatus, activeMatch, leaveQueue, hideMatchModal } = useMatch();

  const [isOpen, setIsOpen] = useState(false);
  const [countdown, setCountdown] = useState(DEFAULT_COUNTDOWN);
  const [matchId, setMatchId] = useState(null);
  const [players, setPlayers] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [expiresAt, setExpiresAt] = useState(null);
  const timerRef = useRef(null);
  const pusherRef = useRef(null);


  const { key, cluster } = useMemo(() => ({
    key: import.meta.env.VITE_PUSHER_APP_KEY || "d7ea45ce79927e8260a4",
    cluster: import.meta.env.VITE_PUSHER_APP_CLUSTER || "ap1",
  }), []);

  // Check for existing pending matches on mount
  useEffect(() => {
    if (token) {
      refreshQueueStatus();
    }
  }, [token, refreshQueueStatus]);

  // Handle modal closing - refresh queue status to ensure backend state is synced
  useEffect(() => {
    if (!isOpen && matchId) {
      // Small delay to ensure backend has processed the response
      setTimeout(() => {
        refreshQueueStatus();
      }, 1000);
    }
  }, [isOpen, matchId, refreshQueueStatus]);

  // Handle active match from queue status
  useEffect(() => {
      if (activeMatch && activeMatch.type === 'match_request' && 
          (activeMatch.status === 'pending_acceptance' || activeMatch.status === 'waiting_for_response')) {
        
        // Create player data from the active match
        const matchPlayers = [
          {
            id: activeMatch.other_player.id,
            username: activeMatch.other_player.username,
            avatar: activeMatch.other_player.avatar,
            rank_title: activeMatch.other_player.rank_title || 'Unranked',
            rank_color: activeMatch.other_player.rank_color || '#666666'
          },
          {
            id: 'current_user',
            username: 'You',
            avatar: null,
            rank_title: 'Unranked',
            rank_color: '#666666'
          }
        ];
        
        setMatchId(activeMatch.id);
        setPlayers(matchPlayers);
        
        // Use real timer from backend
        if (activeMatch.expires_at) {
          const expiryTime = new Date(activeMatch.expires_at);
          setExpiresAt(expiryTime);
          
          // Calculate initial countdown
          const now = new Date();
          const remainingMs = expiryTime.getTime() - now.getTime();
          const remainingSeconds = Math.max(0, Math.floor(remainingMs / 1000));
          
          // If the match has already expired, don't show the modal
          if (remainingSeconds <= 0) {
            return;
          }
          
          setCountdown(remainingSeconds);
        } else {
          // Fallback to default
          setCountdown(DEFAULT_COUNTDOWN);
        }
        
        setIsOpen(true);
      }
  }, [activeMatch]);

  // Initialize Echo (Pusher) and subscribe to match events
  useEffect(() => {
    if (!key || !cluster || !token || !user?.id) {
      return;
    }

    try {
      const echo = new Echo({
        broadcaster: 'pusher',
        key,
        cluster,
        forceTLS: true,
        enabledTransports: ['wss'],
        authEndpoint: getApiUrl('/broadcasting/auth'),
        auth: {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      });
      pusherRef.current = echo;

      // Subscribe to user-specific channel for better targeting
      const channel = echo.channel(`user-matches.${user.id}`);

      channel.listen('.match-found', (event) => {
        // event: { match_id, players: [{id, username, avatar, rank_title, rank_color}], expires_at, expires_in }
        setMatchId(event?.match_id || null);
        setPlayers(Array.isArray(event?.players) ? event.players : null);
        
        // Use real timer from backend
        if (event?.expires_at) {
          const expiryTime = new Date(event.expires_at);
          setExpiresAt(expiryTime);
          
          // Calculate initial countdown
          const now = new Date();
          const remainingMs = expiryTime.getTime() - now.getTime();
          const remainingSeconds = Math.max(0, Math.floor(remainingMs / 1000));
          
          setCountdown(remainingSeconds);
        } else {
          // Fallback to expires_in or default
          const seconds = Math.max(1, Math.min(DEFAULT_COUNTDOWN, Math.floor(event?.expires_in ?? DEFAULT_COUNTDOWN)));
          setCountdown(seconds);
        }
        
        setIsOpen(true);
      });

      channel.listen('.match-cancelled', async (event) => {
        // Trigger cleanup of expired matches to ensure both users' queues are updated
        try {
          await apiRequest('/test/cleanup-expired-matches', {}, "get", { headers: { Authorization: `Bearer ${token}` } });
        } catch (cleanupError) {
          // Silent fail for cleanup
        }
        
        // Exit fullscreen when match is cancelled
        exitFullscreen();
        cleanupAndClose();
      });

      return () => {
        try {
          echo.leave('private-user-matches');
          echo.disconnect();
        } catch (err) {
          // Silent fail for cleanup
        }
      };
    } catch (err) {
      // Silent fail for Echo initialization
    }
  }, [key, cluster, token, user]);

  // Countdown timer - uses real expiry time from backend
  useEffect(() => {
    if (!isOpen || !expiresAt) return;
    
    if (timerRef.current) clearInterval(timerRef.current);
    
    const updateCountdown = () => {
      const now = new Date();
      const remainingMs = expiresAt.getTime() - now.getTime();
      const remainingSeconds = Math.max(0, Math.floor(remainingMs / 1000));
      
      setCountdown(remainingSeconds);
      
      if (remainingSeconds <= 0) {
        clearInterval(timerRef.current);
        timerRef.current = null;
        // Auto-decline when time runs out
        handleRespond(false);
        // Exit fullscreen when time runs out
        exitFullscreen();
      }
    };
    
    // Update immediately
    updateCountdown();
    
    // Then update every second
    timerRef.current = setInterval(updateCountdown, 1000);
    
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [isOpen, expiresAt]);

  const exitFullscreen = () => {
    try {
      if (document.fullscreenElement) {
        document.exitFullscreen();
      }
    } catch (error) {
      // Silent fail for fullscreen exit
    }
  };

  const cleanupAndClose = () => {
    setIsOpen(false);
    setPlayers(null);
    setMatchId(null);
    setExpiresAt(null);
    setCountdown(DEFAULT_COUNTDOWN);
    
    // Also hide the Quick Match queue modal
    hideMatchModal();
  };

  const handleRespond = async (accept) => {
    if (!token || !matchId || isSubmitting) {
      return;
    }
    
    setIsSubmitting(true);
    try {
      const endpoint = accept
        ? `/api/student/quick-match/requests/${matchId}/accept`
        : `/api/student/quick-match/requests/${matchId}/decline`;
      
      await apiRequest(endpoint, {}, "post", { headers: { Authorization: `Bearer ${token}` } });
      
      // Trigger cleanup of expired matches to ensure both users' queues are updated
      try {
        await apiRequest('/test/cleanup-expired-matches', {}, "get", { headers: { Authorization: `Bearer ${token}` } });
      } catch (cleanupError) {
        // Silent fail for cleanup
      }
      
      // If declining, exit fullscreen
      if (!accept) {
        exitFullscreen();
      }
    } catch (err) {
      // Silent fail for response
    } finally {
      setIsSubmitting(false);
      cleanupAndClose();
    }
  };

  
  if (!isOpen || !Array.isArray(players) || players.length < 2) return null;

  return (
    <div className={styles.overlay}>
      <div className={styles.modal}>
        <div className={styles.header}>
          <div className={styles.title}>Match Found</div>
          <div className={styles.timer}>
            <FaClock />
            <span>{String(Math.floor(countdown / 60)).padStart(2, '0')}:{String(countdown % 60).padStart(2, '0')}</span>
          </div>
        </div>

        <div className={styles.playersRow}>
          {players.slice(0, 2).map((p, idx) => (
            <div key={idx} className={styles.playerCard}>
              <div className={styles.avatarWrapper}>
                {p?.avatar ? (
                  <img src={getStorageUrl(p.avatar)} alt={p?.username || 'Player'} />
                ) : (
                  <div className={styles.avatarFallback}>{(p?.username || 'P')[0].toUpperCase()}</div>
                )}
              </div>
              <div className={styles.playerInfo}>
                <div className={styles.username}>{p?.username || 'Unknown'}</div>
                <div className={styles.rank} style={{ color: p?.rank_color || 'var(--tertiary-text)' }}>
                  {p?.rank_title || 'Unranked'}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className={styles.actions}>
          <button
            onClick={() => handleRespond(true)}
            className={styles.acceptBtn}
            disabled={isSubmitting}
          >
            <FaCheck /> Accept
          </button>
          <button
            onClick={() => handleRespond(false)}
            className={styles.declineBtn}
            disabled={isSubmitting}
          >
            <FaTimes /> Decline
          </button>
        </div>
      </div>
    </div>
  );
};

MatchFoundModal.propTypes = {};

export default MatchFoundModal;


