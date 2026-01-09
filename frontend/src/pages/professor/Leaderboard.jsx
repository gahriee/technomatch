import React, { useEffect } from 'react';
import { useOutletContext } from 'react-router-dom'; 
import styles from './Leaderboard.module.scss';
import LeaderboardCard from '../../components/LeaderboardCard';
import ModuleLoader from '../../components/common/ModuleLoader';
import Select from '../../components/common/Select';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import { FaChevronLeft, FaChevronRight, FaUserSlash, FaSearch, FaFilter, FaTable, FaTimes, FaUser, FaTrophy, FaChartLine, FaCode, FaGamepad, FaGraduationCap } from 'react-icons/fa';
import { getStorageUrl } from '../../config/api';
import Spinner from '../../components/common/Spinner';
import { useLeaderboardStore } from '../../stores/professor/useLeaderboardStore';
import { IoIosRefresh } from "react-icons/io";

const processAvatarUrl = (rawAvatarPath) => {
    if (!rawAvatarPath) return null;
    
    if (rawAvatarPath.startsWith('http://') || rawAvatarPath.startsWith('https://')) {
        return rawAvatarPath;
    }
    
    return getStorageUrl(rawAvatarPath);
};

const EmptyLeaderboardSlot = ({ position }) => {
  return (
    <div className={styles.emptySlot}>
      <div className={styles.emptyRank}>
        <span>{position}</span>
      </div>
      <div className={styles.emptyPlayerInfo}>
        <div className={styles.emptyAvatar}>
          <FaUserSlash />
        </div>
        <div className={styles.emptyDetails}>
          <div className={styles.emptyName}>No player yet</div>
          <div className={styles.emptyLevel}>---</div>
        </div>
      </div>
      <div className={styles.emptyStats}>
        <div className={styles.emptyRating}>---</div>
        <div className={styles.emptyStatRow}>
          <span>No data</span>
        </div>
      </div>
    </div>
  );
};

const UserDetailsModal = ({ userDetails, isOpen, onClose }) => {
  if (!isOpen || !userDetails) return null;

  const { profile, leaderboard, statistics, problem_progress } = userDetails;
  const finalAvatarUrl = processAvatarUrl(profile.avatar);

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <div className={styles.userHeader}>
            <div className={styles.userAvatar}>
              {finalAvatarUrl ? (
                <img src={finalAvatarUrl} alt={profile.display_name} />
              ) : (
                <div className={styles.avatarPlaceholder}>
                  {profile.initials}
                </div>
              )}
            </div>
            <div className={styles.userInfo}>
              <h2>{profile.display_name}</h2>
              <p className={styles.userUsername}>@{profile.username}</p>
              {profile.university && (
                <p className={styles.userUniversity}>
                  <FaGraduationCap /> {profile.university}
                </p>
              )}
            </div>
          </div>
          <button className={styles.closeButton} onClick={onClose}>
            <FaTimes />
          </button>
        </div>

        <div className={styles.modalBody}>
          <div className={styles.section}>
            <h3><FaTrophy /> Leaderboard Position</h3>
            <div className={styles.leaderboardInfo}>
              <div className={styles.positionCard}>
                <span className={styles.positionNumber}>#{leaderboard.position}</span>
                <span className={styles.positionLabel}>Position</span>
              </div>
              <div className={styles.statsGrid}>
                <div className={styles.statItem}>
                  <span className={styles.statValue}>{leaderboard.rating}</span>
                  <span className={styles.statLabel}>Rating</span>
                </div>
                <div className={styles.statItem}>
                  <span className={styles.statValue}>{leaderboard.points}</span>
                  <span className={styles.statLabel}>Points</span>
                </div>
                {leaderboard.rank && (
                  <div className={styles.statItem}>
                    <span 
                      className={styles.statValue}
                      style={{ color: leaderboard.rank.color }}
                    >
                      {leaderboard.rank.title}
                    </span>
                    <span className={styles.statLabel}>Rank</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className={styles.section}>
            <h3><FaCode /> Problem Solving</h3>
            <div className={styles.statsGrid}>
              <div className={styles.statCard}>
                <span className={styles.statValue}>{statistics.problems_solved}</span>
                <span className={styles.statLabel}>Total Solved</span>
              </div>
            </div>

            {problem_progress.by_difficulty && Object.keys(problem_progress.by_difficulty).length > 0 && (
              <div className={styles.difficultyBreakdown}>
                <h4>Problems by Difficulty</h4>
                <div className={styles.difficultyGrid}>
                  {Object.entries(problem_progress.by_difficulty).map(([difficulty, count]) => (
                    <div key={difficulty} className={`${styles.difficultyItem} ${styles[`difficulty${difficulty.charAt(0).toUpperCase() + difficulty.slice(1)}`]}`}>
                      <span className={styles.difficultyCount}>{count}</span>
                      <span className={styles.difficultyLabel}>{difficulty}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {problem_progress.recent_problems && problem_progress.recent_problems.length > 0 && (
              <div className={styles.recentProblems}>
                <h4>Recent Problems Solved</h4>
                <div className={styles.problemsList}>
                  {problem_progress.recent_problems.slice(0, 5).map((problem, index) => (
                    <div key={index} className={styles.problemItem}>
                      <span className={styles.problemTitle}>{problem.title}</span>
                      <span className={`${styles.problemDifficulty} ${styles[`difficulty${problem.difficulty.charAt(0).toUpperCase() + problem.difficulty.slice(1)}`]}`}>
                        {problem.difficulty}
                      </span>
                      <span className={styles.problemDate}>{new Date(problem.solved_at).toLocaleDateString()}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className={styles.section}>
            <h3><FaGamepad /> Match Statistics</h3>
            <div className={styles.matchStats}>
              <div className={styles.matchType}>
                <h4>Ranked Matches</h4>
                <div className={styles.matchGrid}>
                  <div className={styles.matchStat}>
                    <span className={styles.matchValue}>{statistics.ranked_stats.wins}</span>
                    <span className={styles.matchLabel}>Wins</span>
                  </div>
                  <div className={styles.matchStat}>
                    <span className={styles.matchValue}>{statistics.ranked_stats.losses}</span>
                    <span className={styles.matchLabel}>Losses</span>
                  </div>
                  <div className={styles.matchStat}>
                    <span className={styles.matchValue}>{statistics.ranked_stats.draws || 0}</span>
                    <span className={styles.matchLabel}>Draws</span>
                  </div>
                </div>
              </div>

              <div className={styles.matchType}>
                <h4>Competitions</h4>
                <div className={styles.matchGrid}>
                  <div className={styles.matchStat}>
                    <span className={styles.matchValue}>{statistics.battle_royale_stats.firsts}</span>
                    <span className={styles.matchLabel}>1st Place</span>
                  </div>
                  <div className={styles.matchStat}>
                    <span className={styles.matchValue}>{statistics.battle_royale_stats.seconds}</span>
                    <span className={styles.matchLabel}>2nd Place</span>
                  </div>
                  <div className={styles.matchStat}>
                    <span className={styles.matchValue}>{statistics.battle_royale_stats.thirds}</span>
                    <span className={styles.matchLabel}>3rd Place</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className={styles.section}>
            <h3><FaChartLine /> Overall Performance</h3>
            <div className={styles.performanceGrid}>
              <div className={styles.performanceCard}>
                <span className={styles.performanceValue}>{statistics.ranked_stats.win_rate}%</span>
                <span className={styles.performanceLabel}>Rank Win Rate</span>
              </div>
              <div className={styles.performanceCard}>
                <span className={styles.performanceValue}>{statistics.battle_royale_stats.win_rate}%</span>
                <span className={styles.performanceLabel}>Competition Win Rate</span>
              </div>
            </div>
          </div>

          {profile.bio && (
            <div className={styles.section}>
              <h3><FaUser /> About</h3>
              <p className={styles.userBio}>{profile.bio}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const Leaderboard = () => {
  const { addNotification } = useOutletContext();
  const token = localStorage.getItem('token');
  const {
    leaderboardData,
    pagination,
    loading,
    availableRanks,
    availableLanguages,
    selectedRank,
    selectedLanguage,
    searchQuery,
    selectedUser,
    userDetails,
    modalLoading,
    setSelectedRank,
    setSelectedLanguage,
    setSearchQuery,
    fetchLeaderboardData,
    fetchAvailableRanks,
    fetchAvailableLanguages,
    fetchUserDetails,
    handleUserClick,
    closeModal,
    resetFilters,
    refresh,
  } = useLeaderboardStore();

  useEffect(() => {
    if (token) {
      fetchLeaderboardData(1);
      fetchAvailableRanks();
      fetchAvailableLanguages();
    }
  }, [token, selectedRank, selectedLanguage, searchQuery, fetchLeaderboardData, fetchAvailableRanks, fetchAvailableLanguages]);

  const handleRankChange = (event) => {
    setSelectedRank(event.target.value);
  };

  const handleLanguageChange = (event) => {
    setSelectedLanguage(event.target.value);
  };

  const handleSearchChange = (event) => {
    setSearchQuery(event.target.value);
  };

  const handleResetFilters = () => {
    resetFilters();
  };

  const handlePageChange = (newPage) => {
    if (newPage < 1 || newPage > pagination.total_pages) return;
    fetchLeaderboardData(newPage);
  };

  const handleRefresh = () => {
    refresh();
  };

  const handleUserClickLocal = (userId) => {
    handleUserClick(userId);
    fetchUserDetails(userId); 
  };

  const handleCloseModal = () => {
    closeModal();
  };

  const renderLeaderboardEntries = () => {
    const entries = [...leaderboardData];
    const startPosition = (pagination.current_page - 1) * pagination.per_page + 1;
    
    return entries.map((player, index) => {
      if (player.empty) {
        return <EmptyLeaderboardSlot key={`empty-${player.position}`} position={player.position} />;
      }
      
      const playerAvatarUrl = processAvatarUrl(player.avatar);

      return (
        <div 
          key={player.user_id}
          className={styles.clickableCard}
          onClick={() => handleUserClickLocal(player.user_id)} 
        >
          <LeaderboardCard
            rank={player.position || startPosition + index}
            player={player.username}
            points={player.points}
            winRate={player.win_rate}
            matchesPlayed={player.matches_played}
            avatar={playerAvatarUrl} 
            rankTitle={player.rank_title}
            rankColor={player.rank_color}
          />
        </div>
      );
    });
  };

  return (
    <div className={styles.leaderboardContainer}>
      <div className={styles.headerContainer}>
        <h2>Student Leaderboard</h2>
        <div className={styles.headerActions}>
          <Button 
            onClick={handleRefresh} 
            variant="outline" 
            hoverEffect="standard"
            disabled={loading}
          >
            <span className={loading ? styles.spinning : ''}>
              <IoIosRefresh />
            </span>
            Refresh
          </Button>
        </div>
      </div>

      <div className={styles.filterContainer}>
        <div className={styles.col}>
          <h3><FaFilter /> Filter Students</h3>
          <div className={styles.row}>
            <Input
              type="text"
              id="search"
              value={searchQuery}
              onChange={handleSearchChange}
              placeholder="Search by username..."
              icon={<FaSearch />}
            />
            <Select
              id="rank"
              value={selectedRank}
              onChange={handleRankChange}
              options={[
                ...availableRanks.map((rank) => ({
                  value: rank.title,
                  label: rank.title
                }))
              ]}
              placeholder="Overall"
            />
            <Select
              id="language"
              value={selectedLanguage}
              onChange={handleLanguageChange}
              options={[
                ...availableLanguages.map((language) => ({
                  value: language.id,
                  label: language.name
                }))
              ]}
              placeholder="All Languages"
            />
            <Button onClick={handleResetFilters} variant="primary" hoverEffect="shine">
              <IoIosRefresh /> Reset
            </Button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className={styles.loadingContainer}>
          <div className={styles.loadingContent}>
            <Spinner size="large" />
            <h2>Loading Leaderboard</h2>
            <p>Please wait while we fetch the student data...</p>
          </div>
        </div>
      ) : (
        <div className={styles.tableContainer}>
          <h3><FaTable /> Top Students</h3>
          {leaderboardData.length === 0 ? (
            <div className={styles.noResults}>
              <FaUserSlash />
              <p>No students found matching your filters.</p>
            </div>
          ) : (
            <div className={styles.leaderboardList}>
              {renderLeaderboardEntries()}
            </div>
          )}
        </div>
      )}

      <div className={styles.pagination}>
        <div className={styles.paginationControls}>
          <div className={styles.paginationPages}>
            <span className={styles.paginationInfo}>
              Page {pagination.current_page} of {Math.max(pagination.total_pages, 1)}
            </span>

            <div className={styles.paginationButtons}>
              <Button
                onClick={() => handlePageChange(pagination.current_page - 1)}
                variant="outline"
                disabled={pagination.current_page === 1}
                size="sm"
              >
                <FaChevronLeft />
              </Button>
              <div className={styles.pageNumbers}>
                {pagination.total_pages > 0 ? (
                  [...Array(Math.max(pagination.total_pages, 1))].map((_, index) => {
                    const pageNumber = index + 1;
                    const currentPage = pagination.current_page || 1;
                    const totalPages = pagination.total_pages || 1;
                    
                    if (
                      pageNumber === 1 ||
                      pageNumber === totalPages ||
                      (pageNumber >= currentPage - 1 && 
                      pageNumber <= currentPage + 1)
                    ) {
                      return (
                        <Button
                          key={pageNumber}
                          onClick={() => handlePageChange(pageNumber)}
                          variant={pageNumber === currentPage ? "primary" : "outline"}
                          size="sm"
                        >
                          {pageNumber}
                        </Button>
                      );
                    } else if (
                      (pageNumber === 2 && currentPage > 3) ||
                      (pageNumber === totalPages - 1 && 
                      currentPage < totalPages - 2)
                    ) {
                      return <span key={pageNumber} className={styles.pageDots}>...</span>;
                    } else {
                      return null;
                    }
                  })
                ) : null}
              </div>
              <Button
                onClick={() => handlePageChange(pagination.current_page + 1)}
                variant="outline"
                disabled={
                  pagination.current_page >= pagination.total_pages ||
                  !pagination.has_more_pages
                }
                size="sm"
              >
                <FaChevronRight />
              </Button>
            </div>
          </div>
        </div>
      </div>

      <UserDetailsModal 
        userDetails={userDetails}
        isOpen={!!selectedUser}
        onClose={handleCloseModal}
      />

      {modalLoading && (
        <div className={styles.modalLoadingOverlay}>
          <ModuleLoader title="Loading User Details" message="Fetching detailed statistics..." spinnerSize="large" />
        </div>
      )}
    </div>
  );
};

export default Leaderboard;