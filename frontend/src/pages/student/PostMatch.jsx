import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { FaUser, FaCheckCircle, FaClock } from 'react-icons/fa';
import ModuleLoader from '../../components/common/ModuleLoader';
import styles from './PostMatch.module.scss';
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

const PostMatch = () => {
  const { token, userId } = useAuth();
  const { refreshQueueStatus, activeMatch, triggerMatchFinishedCheck } = useMatch();
  const { profileData } = useProfile();
  const tokenRef = useRef(token);
  const profileRef = useRef(profileData);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [lobbyId, setLobbyId] = useState(null);
  const [lobbyStatus, setLobbyStatus] = useState(null);
  const [dataFetched, setDataFetched] = useState(false);
  const [initialLoad, setInitialLoad] = useState(true);

  const getSelfParticipant = () => {
    const p = profileRef.current;
    const username = p?.username || p?.full_name || p?.email;
    const points = typeof p?.points === 'number' ? p.points : null;
    const rankTitle = p?.rank_title || p?.tier;
    const rankColor = p?.rank_color;
    const avatar = p?.avatar ? (p.avatar.startsWith('http') ? p.avatar : getStorageUrl(p.avatar)) : null;
    return {
      user_id: userId,
      username: username || 'You',
      points: points,
      rank: rankTitle ? { title: rankTitle, color: rankColor || undefined } : null,
      avatar: avatar,
    };
  };

  const checkUserFinishedStatus = async (lobbyId) => {
    if (!lobbyId || !tokenRef.current) return false;
    
    try {
      const headers = { headers: { Authorization: `Bearer ${tokenRef.current}` } };
      const response = await apiRequest(
        `/api/student/ranked/lobbies/${lobbyId}/status`,
        {},
        'get',
        headers
      );

      if (response?.data?.players) {
        setLobbyStatus(response.data);
        const currentUser = response.data.players.find(player => player.user_id === userId);
        return currentUser?.finished_at !== null;
      }
    } catch (error) {}
    
    return false;
  };

  const loadState = async () => {
    try {
      setLoading(true);
      setError(null);
      setDataFetched(false);

      // If no activeMatch, try to get the latest match from recent matches
      if (!activeMatch) {
        console.log('No activeMatch, fetching recent matches...');
        try {
          const headers = { headers: { Authorization: `Bearer ${token}` } };
          const response = await apiRequest('/api/student/recent-matches', {}, 'get', headers);
          
          if (response?.data && response.data.length > 0) {
            console.log('Found recent matches:', response.data.length);
            // Get the most recent match
            const recentMatch = response.data[0];
            console.log('Most recent match:', recentMatch);
            
            if (recentMatch.lobby_id) {
              console.log('Fetching lobby details for:', recentMatch.lobby_id);
              // Fetch the lobby details
              try {
                const lobbyResponse = await apiRequest(`/api/student/ranked/lobbies/${recentMatch.lobby_id}`, {}, 'get', headers);
                if (lobbyResponse?.data) {
                  const lobbyData = lobbyResponse.data;
                  console.log('Lobby data received:', lobbyData);
                
                setLobbyId(recentMatch.lobby_id);
                setLobbyStatus({ 
                  status: 'finished', 
                  players: [
                    { 
                      user_id: userId, 
                      finished_at: recentMatch.finished_at,
                      username: getSelfParticipant().username,
                      avatar: getSelfParticipant().avatar,
                      rank_title: getSelfParticipant().rank?.title
                    },
                    { 
                      user_id: 'opponent', 
                      finished_at: null,
                      username: 'Opponent',
                      avatar: null,
                      rank_title: null
                    }
                  ]
                });
                
                // Set participants with current user data
                const currentParticipant = {
                  user_id: userId,
                  username: getSelfParticipant().username,
                  rank: getSelfParticipant().rank,
                  avatar: getSelfParticipant().avatar,
                  finished_at: recentMatch.finished_at,
                };
                
                const otherParticipant = {
                  user_id: 'opponent',
                  username: 'Opponent',
                  rank: null,
                  avatar: null,
                  finished_at: null,
                };
                
                setParticipants([currentParticipant, otherParticipant]);
                setDataFetched(true);
                setLoading(false);
                setInitialLoad(false);
                console.log('Data loaded successfully from recent matches');
                return;
              } else {
                console.error('No lobby data received');
                setError('Failed to load match details');
              }
              } catch (lobbyErr) {
                // If lobby API fails (410 - lobby finished), redirect to dashboard
                if (lobbyErr.status === 410 || lobbyErr.message?.includes('finished')) {
                  console.log('Lobby is finished, redirecting to dashboard');
                  // Clear any session storage flags
                  sessionStorage.removeItem('cameFromRankedMatch');
                  sessionStorage.removeItem('matchJustFinished');
                  // Redirect to dashboard
                  window.location.href = '/dashboard';
                  return;
                } else {
                  console.error('Lobby API error:', lobbyErr);
                  setError('Failed to load match details');
                }
              }
            } else {
              console.error('No lobby_id in recent match');
              setError('No match data available');
            }
          } else {
            console.error('No recent matches found');
            setError('No recent matches found');
          }
        } catch (err) {
          console.error('Failed to fetch recent matches:', err);
          // If it's a 410 error (lobby finished), redirect to dashboard
          if (err.status === 410 || err.message?.includes('finished')) {
            console.log('Lobby is finished, redirecting to dashboard');
            sessionStorage.removeItem('cameFromRankedMatch');
            sessionStorage.removeItem('matchJustFinished');
            window.location.href = '/dashboard';
            return;
          }
          setError('Failed to load match data. Please try refreshing the page.');
        }
        
        setLoading(false);
        setInitialLoad(false);
        return;
      }

      if (activeMatch.type === 'lobby') {
        const hasFinished = await checkUserFinishedStatus(activeMatch.id);
        if (hasFinished) {
          setLobbyId(activeMatch.id);
          setLobbyStatus({ status: activeMatch.status, players: [activeMatch.current_player, activeMatch.other_player] });
          
          const other = activeMatch.other_player || {};
          const current = activeMatch.current_player || {};
          
          const otherParticipant = {
            user_id: other.id,
            username: other.username,
            ready: other.response === 'accepted',
            rank: other.rank_title ? { title: other.rank_title, color: other.rank_color || undefined } : null,
            avatar: other.avatar ? (other.avatar.startsWith('http') ? other.avatar : getStorageUrl(other.avatar)) : null,
            finished_at: other.finished_at,
          };
          
          const currentParticipant = {
            user_id: current.id || userId,
            username: current.username || getSelfParticipant().username,
            ready: current.response === 'accepted',
            rank: current.rank_title ? { title: current.rank_title, color: current.rank_color || undefined } : getSelfParticipant().rank,
            avatar: current.avatar ? (current.avatar.startsWith('http') ? current.avatar : getStorageUrl(current.avatar)) : getSelfParticipant().avatar,
            finished_at: current.finished_at,
          };
          
          const nextParticipants = [currentParticipant, otherParticipant];
          setParticipants(nextParticipants);
          
          setLoading(false);
          setInitialLoad(false);
          return;
        }
        
        if (activeMatch.status === 'expired' || activeMatch.status === 'cancelled') {
          setError('Match has been cancelled or expired.');
          setLoading(false);
          setInitialLoad(false);
          return;
        }
        
        setLobbyId(activeMatch.id);
        setLobbyStatus({ status: activeMatch.status, players: [activeMatch.current_player, activeMatch.other_player] });
        const other = activeMatch.other_player || {};
        
        if (other.response === 'declined') {
          setError('Opponent declined the match.');
          setLoading(false);
          setInitialLoad(false);
          return;
        }
        
        const otherParticipant = {
          user_id: other.id,
          username: other.username,
          ready: other.response === 'accepted',
          rank: other.rank_title ? { title: other.rank_title, color: other.rank_color || undefined } : null,
          avatar: other.avatar ? (other.avatar.startsWith('http') ? other.avatar : getStorageUrl(other.avatar)) : null,
          finished_at: other.finished_at,
        };
        
        const current = activeMatch.current_player || {};
        const currentParticipant = {
          user_id: current.id || userId,
          username: current.username || getSelfParticipant().username,
          ready: current.response === 'accepted',
          rank: current.rank_title ? { title: current.rank_title, color: current.rank_color || undefined } : getSelfParticipant().rank,
          avatar: current.avatar ? (current.avatar.startsWith('http') ? current.avatar : getStorageUrl(current.avatar)) : getSelfParticipant().avatar,
          finished_at: current.finished_at,
        };
        
        const nextParticipants = [currentParticipant, otherParticipant];
        setParticipants(nextParticipants);
        
        setLoading(false);
        setInitialLoad(false);
        return;
      }

      setLoading(false);
      setInitialLoad(false);
    } catch (e) {
      console.error('Error in loadState:', e);
      setError('Failed to load match data.');
      setLoading(false);
      setInitialLoad(false);
    }
  };

  useEffect(() => {
    tokenRef.current = token;
  }, [token]);

  useEffect(() => {
    profileRef.current = profileData;
  }, [profileData]);

  useEffect(() => {
    // Always start with loading state
    setLoading(true);
    setDataFetched(false);
    loadState();
  }, [activeMatch]);


  useEffect(() => {
    const currentPath = window.location.pathname;
    if (currentPath === '/post-match') {
      const matchJustFinished = sessionStorage.getItem('matchJustFinished');
      if (matchJustFinished === 'true') {
        sessionStorage.removeItem('matchJustFinished');
        // Force reload state when coming from a just-finished match
        setLoading(true);
        setDataFetched(false);
        setTimeout(() => {
          loadState();
        }, 1000);
      } else {
        // Initial load - start loading immediately
        setLoading(true);
        setDataFetched(false);
        loadState();
      }
    }
  }, []);

  useEffect(() => {
    if (!userId) return;

    console.log('PostMatch: Setting up WebSocket listeners', { userId, lobbyId });

    try {
      const echo = getEcho(token);
      if (!echo) return;

      const userChannel = echo.channel(`user-matches.${userId}`);
      const lobbyChannel = lobbyId ? echo.channel(`lobby.${lobbyId}`) : null;
      const unsubs = [];
      
      console.log('PostMatch: Channels created', { 
        userChannel: `user-matches.${userId}`,
        lobbyChannel: lobbyId ? `lobby.${lobbyId}` : null
      });

      // Listen to user-specific channel for match completion
      unsubs.push(
        userChannel.listen('.match-finished', (data) => {
          console.log('PostMatch: Match finished event received:', data);
          if (data.lobby_id) {
            refreshQueueStatus();
            triggerMatchFinishedCheck(data.lobby_id);
          }
        })
      );

      // Listen to lobby channel for match completion
      if (lobbyChannel) {
        console.log('PostMatch: Setting up lobby channel listener for lobbyId:', lobbyId);
        unsubs.push(
          lobbyChannel.listen('.match-finished', (data) => {
            console.log('PostMatch: Lobby match finished received:', data);
            if (data.lobby_id) {
              refreshQueueStatus();
              triggerMatchFinishedCheck(data.lobby_id);
            }
          })
        );
      } else {
        console.log('PostMatch: No lobbyId available for lobby channel');
      }

      unsubs.push(
        userChannel.listen('.match-found', (data) => {
          loadState();
        })
      );

      unsubs.push(
        userChannel.listen('.match-cancelled', (data) => {
          loadState();
        })
      );

      unsubs.push(
        userChannel.listen('.match-expired', (data) => {
          loadState();
        })
      );

      unsubs.push(
        userChannel.listen('.match-finished', (data) => {
          console.log('Match finished event received in PostMatch:', data);
          // Refresh status and trigger match finished check to show match summary immediately
          if (data.lobby_id) {
            console.log('Match finished, refreshing status and triggering match completion check for lobbyId:', data.lobby_id);
            // Refresh queue status to update match state
            refreshQueueStatus();
            // Trigger match finished check
            triggerMatchFinishedCheck(data.lobby_id);
          }
        })
      );

      unsubs.push(
        userChannel.listen('.player-finished', (data) => {
          console.log('Player finished event received in PostMatch:', data);
          // When other player finishes, refresh status and check if match is complete
          if (data.lobby_id) {
            console.log('Other player finished, refreshing status and checking match completion for lobbyId:', data.lobby_id);
            // Refresh queue status to update match state
            refreshQueueStatus();
            // Check if match is complete
            triggerMatchFinishedCheck(data.lobby_id);
          }
        })
      );

      return () => {
        unsubs.forEach(unsub => {
          try { unsub(); } catch {}
        });
      };
    } catch (error) {
      console.error('WebSocket setup failed:', error);
    }
  }, [userId, token, loadState, triggerMatchFinishedCheck]);

  // Check for match completion periodically when on post-match page
  // Reduced frequency since we have event-driven triggers
  useEffect(() => {
    if (!lobbyId) return;

    const checkMatchCompletion = () => {
      console.log('Periodic check for match completion for lobbyId:', lobbyId);
      triggerMatchFinishedCheck(lobbyId);
    };

    // Check immediately
    checkMatchCompletion();

    // Check every 10 seconds (reduced from 5s since we have event triggers)
    const interval = setInterval(checkMatchCompletion, 10000);

    return () => clearInterval(interval);
  }, [lobbyId, triggerMatchFinishedCheck]);

  if (loading || initialLoad || (!participants.length && !error)) {
    const loadingMessage = !dataFetched 
      ? "Fetching your latest match results..." 
      : "Loading match details...";
    
    return (
      <ModuleLoader 
        title="Loading Match Results..." 
        message={loadingMessage}
        spinnerSize="large"
      />
    );
  }

  if (error) {
    return (
      <ModuleLoader 
        title="Match Not Available" 
        message={error} 
        spinnerSize="large"
      />
    );
  }

  // Guard against empty UI - show loading if no participants and no error
  if (!participants.length && !error) {
    return (
      <ModuleLoader 
        title="Loading Match Results..." 
        message="Preparing match results..." 
        spinnerSize="large"
      />
    );
  }

  return (
    <motion.div className={styles.roomContainer} variants={containerVariants} initial="hidden" animate="visible">
      <motion.div className={styles.roomHeader} variants={itemVariants}>
        <h1>Match Results</h1>
      </motion.div>

      <motion.div className={styles.battleground} variants={itemVariants}>
        <div className={styles.playerCard}>
          <div className={`${styles.player} ${participants[0]?.ready ? styles.ready : ''} ${!participants[0] ? styles.empty : ''}`}>
            {participants[0] ? (
              <>
                <div className={styles.playerContent}>
                  <div className={styles.playerAvatar}>
                    {participants[0].avatar ? (
                      <img src={participants[0].avatar} alt={participants[0].username} />
                    ) : (
                      <div className={styles.avatarPlaceholder}>{participants[0].username?.charAt(0).toUpperCase() || 'U'}</div>
                    )}
                  </div>
                  <h3>{participants[0].username}</h3>
                  <div className={styles.playerRating}>
                    {participants[0].rank && (
                      <span className={styles.playerRank} style={{ color: participants[0].rank.color }}>
                        {participants[0].rank.title}
                      </span>
                    )}
                  </div>
                  <div className={styles.matchStatus}>
                    <span className={participants[0].finished_at ? styles.finished : styles.inProgress}>
                      {participants[0].finished_at ? (
                        <>
                          <FaCheckCircle /> Finished
                        </>
                      ) : (
                        <>
                          <FaClock /> In Progress
                        </>
                      )}
                    </span>
                  </div>
                </div>
              </>
            ) : (
              <div className={styles.emptyPlayerContent}>
                <div className={`${styles.emptyAvatar} ${styles.pulsingAvatar}`}>
                  <FaUser />
                </div>
                <span className={styles.waitingText}>Waiting for Player</span>
              </div>
            )}
          </div>
        </div>

        <div className={styles.versus}>VS</div>

        <div className={styles.playerCard}>
          <div className={`${styles.player} ${participants[1]?.ready ? styles.ready : ''} ${!participants[1] ? styles.empty : ''}`}>
            {participants[1] ? (
              <>
                <div className={styles.playerContent}>
                  <div className={styles.playerAvatar}>
                    {participants[1].avatar ? (
                      <img src={participants[1].avatar} alt={participants[1].username} />
                    ) : (
                      <div className={styles.avatarPlaceholder}>{participants[1].username?.charAt(0).toUpperCase() || 'U'}</div>
                    )}
                  </div>
                  <h3>{participants[1].username}</h3>
                  <div className={styles.playerRating}>
                    {participants[1].rank && (
                      <span className={styles.playerRank} style={{ color: participants[1].rank.color }}>
                        {participants[1].rank.title}
                      </span>
                    )}
                  </div>
                  <div className={styles.matchStatus}>
                    <span className={participants[1].finished_at ? styles.finished : styles.inProgress}>
                      {participants[1].finished_at ? (
                        <>
                          <FaCheckCircle /> Finished
                        </>
                      ) : (
                        <>
                          <FaClock /> In Progress
                        </>
                      )}
                    </span>
                  </div>
                </div>
              </>
            ) : (
              <div className={styles.emptyPlayerContent}>
                <div className={`${styles.emptyAvatar} ${styles.pulsingAvatar}`}>
                  <FaUser />
                </div>
                <span className={styles.waitingText}>Waiting for Player</span>
              </div>
            )}
          </div>
        </div>
      </motion.div>

      <motion.div className={styles.roomActions} variants={itemVariants}>
        {!lobbyStatus || lobbyStatus.status === 'pending' || lobbyStatus.status === 'ready' ? (
          <div className={styles.matchOngoingMessage}>
            <h3>Match in Progress</h3>
            <p>Players are currently competing.</p>
          </div>
        ) : (
          <div className={styles.matchOngoingMessage}>
            <h3>Match in Progress</h3>
            <p>Players are currently competing.</p>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
};

export default PostMatch;
