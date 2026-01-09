import React, { useState, useEffect } from "react";
import { FaTrophy, FaChevronUp, FaChevronDown, FaArrowRight, FaCode } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import styles from "./Dashboard.module.scss";
import StatsCard from "../../components/StatsCard";
import MatchItem from "../../components/MatchItem";
import LeaderboardCard from "../../components/LeaderboardCard";
import ModuleLoader from "../../components/common/ModuleLoader";
import Button from "../../components/common/Button";
import { useAuth } from "../../contexts/AuthContext";
import { useMatch } from "../../contexts/MatchContext";
import RankedStatsRow from "../../components/RankedStatsRow";
import BattleRoyaleStatsRow from "../../components/BattleRoyaleStatsRow";
import ProfileCard from "../../components/ProfileCard";
import RankProgressCard from "../../components/RankProgressCard";
import { apiRequest } from "../../utils/apiRequests";
import ConfirmationModal from "../../components/common/ConfirmationModal";
import EditProfileModal from "../../components/EditProfileModal";
import { getStorageUrl } from "../../config/api";
import ChangePasswordModal from "../../components/ChangePasswordModal";
import { useProfile } from "../../contexts/ProfileContext";

const StudentDashboard = () => {
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 1024);
  const [showEditProfileModal, setShowEditProfileModal] = useState(false);
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
  const { refreshProfile } = useProfile();
  const { user, token } = useAuth();
  const { joinQueue, showMatchModal, isLoading, isInQueue } = useMatch();
  const navigate = useNavigate();

  const processAvatarUrl = (path) => {
    if (!path) return null;
    return path.startsWith('http') ? path : getStorageUrl(path);
  };

  const fetchDashboard = async () => {
    try {
      const headers = token ? { headers: { Authorization: `Bearer ${token}` } } : {};
      const response = await apiRequest('/api/student/dashboard', {}, 'get', headers);

      if (response && response.status === 'success' && response.data) {
        const data = response.data;
        const profile = data.profile || {};
        const rank = data.rank || {};
        const ranked = data.ranked_stats || {};
        const br = data.competition || {};
        const overall = data.overall || {};

        setDashboardData({
          user_stats: {
            firstName: profile.first_name,
            lastName: profile.last_name,
            username: profile.username,
            gender: profile.gender,
            bio: profile.bio,
            university: profile.university,
            avatar: processAvatarUrl(profile.avatar),
            rankPosition: rank.position ? `#${rank.position}` : null,
            topPercentage: typeof rank.top_percentage === 'number' ? `Top ${rank.top_percentage}%` : null,
            rating: rank.rating,
            rank: rank.rank,
            points: rank.points,
            rankMinPoints: rank.rank_min_points,
            rankMaxPoints: rank.rank_max_points,
            icon: rank.icon,
            color: rank.color,
            problemsSolved: overall.problems_solved,
            solvedThisWeek: overall.solved_this_week,
            winRate: overall.win_rate ? `${overall.win_rate}%` : null,
            winRateChange: overall.win_rate_change ? `${overall.win_rate_change > 0 ? '+' : ''}${overall.win_rate_change}%` : null,
            rankedWins: ranked.rankedWins,
            rankedLosses: ranked.rankedLosses,
            rankedDraws: ranked.rankedDraws,
            rankedMatches: ranked.rankedMatches,
            brFirsts: br.first,
            brSeconds: br.second,
            brThirds: br.third,
            brMatches: br.total,
          },
          recent_matches: Array.isArray(data.recent_matches) ? data.recent_matches : [],
          leaderboard: Array.isArray(data.leaderboard) ? data.leaderboard : [],
        });
        setError(null);
      }
    } catch (e) {
      setError('Failed to load dashboard data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 300);
  };

  const handleProfileUpdate = () => {
    fetchDashboard();
    if (refreshProfile) {
      refreshProfile();
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, [token, user]);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 1024);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleQuickMatchClick = () => {
    if (isInQueue || isLoading) return;
    setShowInfoModal(true);
  };

  const handleAcceptQueue = async () => {
    if (isLoading || isInQueue) return;
    const success = await joinQueue();
    if (success) {
      setShowInfoModal(false);
      showMatchModal();
    }
  };

  const handleCancelQueue = () => {
    if (isLoading) return;
    setShowInfoModal(false);
  };

  if (loading && !refreshing) {
    return <ModuleLoader title="Loading dashboard..." message="Fetching your stats and recent activity" spinnerSize="large" />;
  }

  if (error) {
    return (
      <div className={styles.errorContainer}>
        <p className={styles.errorMessage}>{error}</p>
        <Button variant="primary" onClick={handleRefresh}>Retry</Button>
      </div>
    );
  }

  const { user_stats: userStats, leaderboard, recent_matches: recentMatches } = dashboardData || {};

  return (
    <div className={styles.dashboardContainer}>
      <div className={styles.headerContainer}>
        <h1 className={styles.headerTitle}>Dashboard</h1>
      </div>

      {userStats && (
        <EditProfileModal
          isOpen={showEditProfileModal}
          onClose={() => setShowEditProfileModal(false)}
          onProfileUpdate={handleProfileUpdate}
          currentUser={userStats}
        />
      )}

      <ChangePasswordModal
        isOpen={showChangePasswordModal}
        onClose={() => setShowChangePasswordModal(false)}
      />

      <ConfirmationModal
        isOpen={showInfoModal}
        title="Join Matchmaking Queue"
        icon={<FaTrophy />}
        confirmText={isLoading ? "Joining Queue..." : "Join Queue"}
        cancelText="Cancel"
        onConfirm={handleAcceptQueue}
        onCancel={handleCancelQueue}
        isLoading={isLoading}
        disabled={isInQueue}
      >
        <p>Ready to find a match?</p>
        <p>When a match is found and you accept it, you'll be automatically switched to fullscreen mode to maintain the integrity of the competition and prevent cheating.</p>
        {isInQueue && (
          <p style={{color: 'var(--primary-color)', fontWeight: '600', marginTop: '1rem'}}>
            You are already in the matchmaking queue!
          </p>
        )}
      </ConfirmationModal>

      <div className={styles.mainLayout}>
        <div className={styles.leftColumn}>
          <div className={styles.statsSection}>
            <div className={styles.sectionHeader}>
              <div>
                <h2 className={styles.sectionTitle}>Overall Stats</h2>
                <div className={styles.sectionSubtitle}>Overview across all modes</div>
              </div>
            </div>
            <div className={styles.statsGrid}>
              <StatsCard
                title="Rank"
                value={userStats?.rankPosition || "#-"}
                subtext={userStats?.topPercentage || "Unranked"}
                trend={userStats?.rankChange && userStats.rankChange.type !== 'none' ? {
                  value: userStats.rankChange.value,
                  type: userStats.rankChange.type,
                  icon: userStats.rankChange.type === 'up' ? <FaChevronUp /> : <FaChevronDown />
                } : null}
              />

              <StatsCard
                title="Problems Solved"
                value={userStats?.problemsSolved || 0}
                subtext={userStats?.solvedThisWeek && userStats.solvedThisWeek > 0 
                  ? <span className={styles.positiveChange}>+{userStats.solvedThisWeek} in the last week</span>
                  : <span className={styles.neutralChange}>No new problems solved this week</span>
                }
                trend={userStats?.solvedThisWeek && userStats.solvedThisWeek > 0 ? {
                  value: userStats.solvedThisWeek,
                  type: 'up',
                  icon: <FaChevronUp />
                } : null}
              />

              <StatsCard
                title="Win Rate"
                value={userStats?.winRate || "0%"}
                subtext={userStats?.winRateChange && userStats.winRateChange !== "+0%"
                  ? <span className={userStats.winRateChange.startsWith('+') 
                      ? styles.positiveChange 
                      : styles.negativeChange}>
                      {userStats.winRateChange} from last game
                    </span>
                  : <span className={styles.neutralChange}>No change from last month</span>
                }
                trend={userStats?.winRateChange && userStats.winRateChange !== "+0%" ? {
                  value: userStats.winRateChange,
                  type: userStats.winRateChange.startsWith('+') ? 'up' : 'down',
                  icon: userStats.winRateChange.startsWith('+') ? <FaChevronUp /> : <FaChevronDown />
                } : null}
                icon={<FaTrophy className={styles.trophyIcon} />}
              />
            </div>
          </div>

          <div className={styles.matchStatsSection}>
            <div className={styles.sectionHeader}>
              <div>
                <h2 className={styles.sectionTitle}>Ranked Matches</h2>
                <div className={styles.sectionSubtitle}>1v1 ranked performance</div>
              </div>
            </div>
            <RankedStatsRow
              wins={userStats?.rankedWins || 0}
              losses={userStats?.rankedLosses || 0}
              draws={userStats?.rankedDraws || 0}
              total={userStats?.rankedMatches || 0}
              winClassName={styles.rankedWin}
              lossClassName={styles.rankedLoss}
            />
            <Button 
                variant="primary" 
                hoverEffect="shine"
                size={isMobile ? 'md' : 'lg'}
                style={{ 
                  width: "100%",
                  padding: isMobile ? "0.75rem 1rem" : "0.875rem 1.25rem",
                  fontSize: isMobile ? "0.875rem" : "1rem"
                }}
                onClick={handleQuickMatchClick}
                disabled={isInQueue || isLoading}
              >
                {isInQueue ? "In Queue..." : "Quick Match"}
              </Button>
          </div>

          <div className={styles.matchStatsSection}>
            <div className={styles.sectionHeader}>
              <div>
                <h2 className={styles.sectionTitle}>Competition</h2>
                <div className={styles.sectionSubtitle}>Multi-player competition performance</div>
              </div>
              <Button 
                variant="primary" 
                onClick={() => navigate('/competitions')}
                size={isMobile ? 'sm' : 'md'}
                style={{ 
                  padding: isMobile ? "0.5rem 0.75rem" : "0.5rem 1rem", 
                  fontSize: isMobile ? "0.8rem" : "0.875rem" 
                }}
              >
                Join Competition
              </Button>
            </div>
            <BattleRoyaleStatsRow
              first={userStats?.brFirsts || 0}
              second={userStats?.brSeconds || 0}
              third={userStats?.brThirds || 0}
              total={userStats?.brMatches || 0}
            />
          </div>

          <div className={styles.matchesSection}>
            <div className={styles.sectionHeader}>
              <div>
                <h2 className={styles.sectionTitle}>Recent Matches</h2>
                <div className={styles.sectionSubtitle}>Your latest coding battles</div>
              </div>
            </div>

            {recentMatches && recentMatches.length > 0 ? (
              <ul className={styles.matchesList}>
                {recentMatches.map((match) => (
                  <MatchItem 
                    key={match.lobby_id} 
                    {...match}
                  />
                ))}
              </ul>
            ) : (
              <div className={styles.emptyState}>
                <FaCode className={styles.emptyStateIcon} />
                <p>No matches yet. Start a coding battle to see your results here!</p>
              </div>
            )}

            <div className={styles.matchesFooter}>
              <Button 
                variant="text" 
                onClick={() => navigate('/recent-matches')}
                size={isMobile ? 'sm' : 'md'}
                style={{ fontSize: isMobile ? "0.8rem" : "0.875rem" }}
              >
                View all matches
                <FaArrowRight className={styles.viewAllIcon} />
              </Button>
            </div>
          </div>
        </div>

        <div className={styles.rightColumn}>
          {!isMobile && (
            <ProfileCard 
              userStats={userStats} 
              user={user} 
              onEditClick={() => setShowEditProfileModal(true)} 
              onChangePasswordClick={() => setShowChangePasswordModal(true)} 
            />
          )}

          <RankProgressCard
            rank={userStats?.rank}
            points={userStats?.points}
            min={userStats?.rankMinPoints || 0}
            max={userStats?.rankMaxPoints || 100}
            icon={userStats?.icon ? <img src={userStats.icon} alt="Rank icon" /> : undefined}
            color={userStats?.color}
          />

          <div className={styles.leaderboardSection}>
            <div className={styles.sectionHeader}>
              <div>
                <h2 className={styles.sectionTitle}>Leaderboard</h2>
                <div className={styles.sectionSubtitle}>Top players this season</div>
              </div>
              <FaTrophy className={styles.leaderboardTrophy} />
            </div>

            {leaderboard && leaderboard.length > 0 ? (
              <div className={styles.leaderboardList}>
                {leaderboard.map((player, index) => (
                    <LeaderboardCard
                      key={player.user_id || player.id}
                      rank={index + 1}
                      player={player.username || player.name}
                      points={parseInt(player.points) || 0}
                      winRate={player.win_rate}
                      avatar={processAvatarUrl(player.avatar)} 
                      matchesPlayed={player.matches_played || 0}
                      rankTitle={player.rank_title}
                      rankColor={player.rank_color}
                    />
                  ))}
              </div>
            ) : (
              <div className={styles.emptyState}>
                <FaTrophy className={styles.emptyStateIcon} />
                <p>No leaderboard data available yet.</p>
              </div>
            )}

            <div className={styles.leaderboardFooter}>
              <Button 
                variant="text" 
                onClick={() => navigate('/leaderboard')}
                size={isMobile ? 'sm' : 'md'}
                style={{ fontSize: isMobile ? "0.8rem" : "0.875rem" }}
              >
                View full leaderboard
                <FaArrowRight className={styles.viewAllIcon} />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StudentDashboard;