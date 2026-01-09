import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FaSignOutAlt, FaUser, FaCheckCircle } from 'react-icons/fa';
import Button from '../../components/common/Button';
import ModuleLoader from '../../components/common/ModuleLoader';
import styles from './RankedLobby.module.scss';
import { useAuth } from '../../contexts/AuthContext';
import { useMatch } from '../../contexts/MatchContext';
import { useProfile } from '../../contexts/ProfileContext';
import { apiRequest } from '../../utils/apiRequests';
import { getStorageUrl } from '../../config/api';
import { getEcho } from '../../utils/echo';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.3, when: 'beforeChildren', staggerChildren: 0.1 } },
};

const itemVariants = { hidden: { y: 20, opacity: 0 }, visible: { y: 0, opacity: 1, transition: { duration: 0.3 } } };

const RankedLobby = () => {
  const { token, userId } = useAuth();
  const { refreshQueueStatus, activeMatch, triggerStatusCheck, triggerQueueStatusRefresh } = useMatch();
  const { profileData } = useProfile();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [isReady, setIsReady] = useState(false);
  const [lobbyId, setLobbyId] = useState(null);
  const [timeLeft, setTimeLeft] = useState(30);
  const [timerActive, setTimerActive] = useState(false);
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [isAccepting, setIsAccepting] = useState(false);
  const [isDeclining, setIsDeclining] = useState(false);

  const hasAcceptedRef = useRef(false);
  const timerStartedRef = useRef(false);
  const currentMatchIdRef = useRef(null);
  const redirectAttemptedRef = useRef(false);

  const requestFullscreen = async () => {
    try {
      const el = document.documentElement;
      if (document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement) return;
      if (el.requestFullscreen) await el.requestFullscreen();
      else if (el.webkitRequestFullscreen) await el.webkitRequestFullscreen();
      else if (el.mozRequestFullScreen) await el.mozRequestFullScreen();
      else if (el.msRequestFullscreen) await el.msRequestFullscreen();
    } catch (err) {}
  };

  const transitionToMatch = useCallback(async (targetLobbyId) => {
    if (redirectAttemptedRef.current) return;
    redirectAttemptedRef.current = true;
    setIsRedirecting(true);

    setTimeout(() => requestFullscreen().catch(() => {}), 100);
    setTimeout(() => navigate(`/ranked/match/${targetLobbyId}`), 1500);
    
    try { await refreshQueueStatus(); } catch (error) {}
  }, [navigate, refreshQueueStatus]);

  const getSelfData = useCallback(() => {
    const p = profileData || {};
    return {
      user_id: userId,
      username: p.username || p.full_name || p.email || 'You',
      points: typeof p.points === 'number' ? p.points : null,
      rank: (p.rank_title || p.tier) ? { title: p.rank_title || p.tier, color: p.rank_color } : null,
      avatar: p.avatar ? (p.avatar.startsWith('http') ? p.avatar : getStorageUrl(p.avatar)) : null,
    };
  }, [profileData, userId]);

  useEffect(() => {
    if (!activeMatch) {
      if (loading) setLoading(false);
      return;
    }

    try {
      if (activeMatch.type === 'match_request') {
        if (activeMatch.status === 'expired' || activeMatch.status === 'cancelled') return;

        const correctLobbyId = activeMatch.lobby_id || activeMatch.id;
        setLobbyId(correctLobbyId);

        const current = activeMatch.current_player || {};
        const other = activeMatch.other_player || {};
        const selfData = getSelfData();

        const currentParticipant = {
          user_id: current.id || userId,
          username: current.username || selfData.username,
          points: current.points ?? selfData.points,
          ready: current.response === 'accepted',
          rank: current.rank_title ? { title: current.rank_title, color: current.rank_color } : selfData.rank,
          avatar: current.avatar ? (current.avatar.startsWith('http') ? current.avatar : getStorageUrl(current.avatar)) : selfData.avatar,
        };

        const otherParticipant = {
          user_id: other.id,
          username: other.username,
          points: other.points,
          ready: other.response === 'accepted',
          rank: other.rank_title ? { title: other.rank_title, color: other.rank_color } : null,
          avatar: other.avatar ? (other.avatar.startsWith('http') ? other.avatar : getStorageUrl(other.avatar)) : null,
        };

        const newParticipants = [currentParticipant, otherParticipant];
        
        setParticipants(prev => {
          if (JSON.stringify(prev) !== JSON.stringify(newParticipants)) return newParticipants;
          return prev;
        });

        if (!hasAcceptedRef.current) setIsReady(current.response === 'accepted');
        else setIsReady(true);

        const matchId = activeMatch.id;
        if (currentMatchIdRef.current !== matchId) {
          currentMatchIdRef.current = matchId;
          timerStartedRef.current = false;
          
          const elapsed = Math.floor((new Date() - new Date(activeMatch.created_at)) / 1000);
          const remaining = Math.max(0, 30 - elapsed);
          setTimeLeft(remaining);
          
          if (elapsed >= 30 && activeMatch.status === 'pending') {
             triggerBackendCleanup().then(handleMatchExpired);
          }
        }

        if (!timerStartedRef.current && (current.response === 'pending' || other.response === 'pending')) {
          setTimerActive(true);
          timerStartedRef.current = true;
        } else if (timerActive && current.response !== 'pending' && other.response !== 'pending') {
          setTimerActive(false);
          timerStartedRef.current = false;
        }
      }
      setLoading(false);
    } catch (e) {
      console.error(e);
      setLoading(false);
    }
  }, [activeMatch, userId, getSelfData, loading, timerActive, transitionToMatch]);

  useEffect(() => {
    if (participants.length === 2 && participants.every(p => p.ready) && lobbyId) {
      transitionToMatch(lobbyId);
    }
  }, [participants, lobbyId, transitionToMatch]);

  useEffect(() => {
    let interval = null;
    if (timerActive && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            setTimerActive(false);
            handleMatchExpired();
            triggerBackendCleanup();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [timerActive, timeLeft]);

  useEffect(() => {
    if (!userId || !token) return;
    const echo = getEcho(token);
    if (!echo) return;

    const channel = echo.channel(`user-matches.${userId}`);
    
    const handleReady = (data) => {
      if (data?.user_id) {
        setParticipants(prev => prev.map(p => p.user_id === data.user_id ? { ...p, ready: true } : p));
        if (data.user_id !== userId) {
          setIsAccepting(false);
          setIsDeclining(false);
        }
      }
    };

    const handleCancel = async () => { 
      setIsAccepting(false); 
      setIsDeclining(false);
      await refreshQueueStatus();
      navigate('/dashboard');
    };
    
    channel.listen('.player-ready', handleReady);
    channel.listen('.match-cancelled', handleCancel);
    channel.listen('.match-expired', handleMatchExpired);

    return () => {
      channel.stopListening('.player-ready');
      channel.stopListening('.match-cancelled');
      channel.stopListening('.match-expired');
    };
  }, [userId, token, navigate, refreshQueueStatus]);

  const triggerBackendCleanup = async () => {
    try {
      await apiRequest('/api/student/quick-match/cleanup-expired', {}, 'post', token ? { headers: { Authorization: `Bearer ${token}` } } : {});
    } catch (error) {}
  };

  const handleMatchExpired = async () => {
    setTimerActive(false);
    timerStartedRef.current = false;
    currentMatchIdRef.current = null;
    await refreshQueueStatus();
    navigate('/dashboard');
  };

  const handleAccept = async () => {
    if (isAccepting) return;
    try {
      setIsAccepting(true);
      if ('Notification' in window && Notification.permission === 'default') await Notification.requestPermission();
      
      const response = await apiRequest(`/api/student/quick-match/lobbies/${lobbyId}/ready`, {}, 'post', token ? { headers: { Authorization: `Bearer ${token}` } } : {});
      
      if (response?.status === 'success') {
        setIsReady(true);
        hasAcceptedRef.current = true;
        setParticipants(prev => prev.map(p => p.user_id === userId ? { ...p, ready: true } : p));
        triggerStatusCheck(lobbyId);
        triggerQueueStatusRefresh();
      } else {
        setError('Failed to accept match.');
      }
    } catch (e) {
      setError('Failed to accept match.');
    } finally {
      setIsAccepting(false);
    }
  };

  const handleDecline = async () => {
    if (isDeclining) return;
    try {
      setIsDeclining(true);
      if (lobbyId) {
        await apiRequest(`/api/student/quick-match/lobbies/${lobbyId}/decline`, {}, 'post', token ? { headers: { Authorization: `Bearer ${token}` } } : {});
        await refreshQueueStatus();
        navigate('/dashboard');
      }
    } catch (error) {
    } finally {
      setIsDeclining(false);
    }
  };

  if (loading) return <ModuleLoader title="Loading Lobby..." message="Please wait while we load the match data..." />;
  if (error) return <ModuleLoader title="Match Not Available" message={error} spinnerSize="large" />;

  return (
    <motion.div className={styles.roomContainer} variants={containerVariants} initial="hidden" animate="visible">
      <motion.div className={styles.roomHeader} variants={itemVariants}>
        <h1>Ranked Match</h1>
      </motion.div>

      <motion.div className={styles.battleground} variants={itemVariants}>
        {[0, 1].map(idx => {
          const p = participants[idx];
          return (
            <React.Fragment key={idx}>
              <div className={styles.playerCard}>
                <div className={`${styles.player} ${p?.ready ? styles.ready : ''} ${!p ? styles.empty : ''}`}>
                  {p ? (
                    <div className={styles.playerContent}>
                      <div className={styles.playerAvatar}>
                        {p.avatar ? <img src={p.avatar} alt={p.username} /> : <div className={styles.avatarPlaceholder}>{p.username?.charAt(0).toUpperCase() || 'U'}</div>}
                      </div>
                      <h3>{p.username}</h3>
                      <div className={styles.playerRating}>
                        {p.rank && <span className={styles.playerRank} style={{ color: p.rank.color }}>{p.rank.title}</span>}
                      </div>
                    </div>
                  ) : (
                    <div className={styles.emptyPlayerContent}>
                      <div className={`${styles.emptyAvatar} ${styles.pulsingAvatar}`}><FaUser /></div>
                      <span className={styles.waitingText}>Waiting for Player</span>
                    </div>
                  )}
                </div>
              </div>
              {idx === 0 && <div className={styles.versus}>{timerActive ? timeLeft : 'VS'}</div>}
            </React.Fragment>
          );
        })}
      </motion.div>

      <motion.div className={styles.roomActions} variants={itemVariants}>
        <Button onClick={handleAccept} disabled={isReady || hasAcceptedRef.current || isAccepting || isDeclining}>
          {isAccepting ? <><span className={styles.spinner}></span>Accepting...</> : <><FaCheckCircle /> {(isReady || hasAcceptedRef.current) ? 'Accepted' : 'Accept'}</>}
        </Button>
        <Button onClick={handleDecline} variant="outline" disabled={isReady || isAccepting || isDeclining}>
          {isDeclining ? <><span className={styles.spinner}></span>Declining...</> : <><FaSignOutAlt /> Decline</>}
        </Button>
      </motion.div>
    </motion.div>
  );
};

export default RankedLobby;