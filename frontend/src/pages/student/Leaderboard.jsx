import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { apiRequest } from '../../utils/apiRequests';
import styles from './Leaderboard.module.scss';
import LeaderboardCard from '../../components/LeaderboardCard';
import ModuleLoader from '../../components/common/ModuleLoader';
import Select from '../../components/common/Select';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import {
  IoIosRefresh,
  IoIosSearch,
  IoIosOptions,
  IoIosArrowBack,
  IoIosArrowForward,
  IoIosWarning
} from "react-icons/io";
import { FaFilter, FaBullseye } from 'react-icons/fa';
import { getStorageUrl } from '../../config/api';

const Leaderboard = () => {
  const { token } = useAuth();
  const [leaderboardData, setLeaderboardData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userRank, setUserRank] = useState(null);
  const [availableRanks, setAvailableRanks] = useState([]);
  const [selectedRank, setSelectedRank] = useState('overall');
  const [searchQuery, setSearchQuery] = useState('');
  const [pagination, setPagination] = useState({
    current_page: 1,
    total_pages: 1,
    total: 0,
    per_page: 10,
    has_more_pages: false
  });

  useEffect(() => {
    if (token) {
      fetchAvailableRanks();
    }
  }, [token]);

  useEffect(() => {
    if (token) {
      fetchLeaderboardData(1);
    }
  }, [selectedRank, searchQuery, token]);

  const processAvatar = (path) => {
    if (!path) return null;
    return (path.startsWith('http://') || path.startsWith('https://'))
      ? path
      : getStorageUrl(path);
  };

  const fetchLeaderboardData = async (page = 1) => {
    try {
      setLoading(true);
      const headers = { headers: { Authorization: `Bearer ${token}` } };
      const response = await apiRequest(
        '/api/student/leaderboard',
        { page, per_page: 10, rank: selectedRank, search: searchQuery },
        'get',
        headers
      );
      
      setLeaderboardData(response.leaderboard || []);
      setPagination(response.pagination || {
        current_page: 1,
        total_pages: 1,
        total: 0,
        per_page: 10,
        has_more_pages: false
      });
      
      if (response.user_rank) {
        setUserRank(response.user_rank);
      }

      if (response.available_ranks) {
        setAvailableRanks(response.available_ranks);
      }
    } catch (error) {
      console.error('Error fetching leaderboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchAvailableRanks = async () => {
    try {
      const headers = { headers: { Authorization: `Bearer ${token}` } };
      const response = await apiRequest(
        '/api/student/leaderboard/ranks',
        {},
        'get',
        headers
      );
      
      if (response.ranks) {
        setAvailableRanks(response.ranks);
      }
    } catch (error) {
      console.error('Error fetching available ranks:', error);
    }
  };

  const handleRankChange = (event) => {
    setSelectedRank(event.target.value);
  };

  const handleSearchChange = (event) => {
    setSearchQuery(event.target.value);
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedRank('overall');
  };

  const handlePageChange = (newPage) => {
    if (newPage < 1 || newPage > pagination.total_pages) return;
    fetchLeaderboardData(newPage);
  };

  const handleRefresh = () => {
    fetchLeaderboardData(pagination.current_page);
    fetchAvailableRanks();
  };

  const renderLeaderboardEntries = () => {
    if (!leaderboardData || leaderboardData.length === 0) {
      return (
        <div className={styles.emptyState}>
          <IoIosWarning />
          <p>No players found matching your criteria.</p>
        </div>
      );
    }

    const startPosition = (pagination.current_page - 1) * pagination.per_page + 1;
    
    return leaderboardData.map((player, index) => (
      <LeaderboardCard
        key={player.user_id}
        rank={player.position || startPosition + index}
        player={player.username}
        points={player.points}
        winRate={player.win_rate}
        matchesPlayed={player.matches_played}
        avatar={processAvatar(player.avatar)}
        rankTitle={player.rank_title}
        rankColor={player.rank_color}
      />
    ));
  };

  return (
    <div className={styles.leaderboardPage}>
      <div className={styles.leaderboardBackground}></div>
      <div className={styles.leaderboardContent}>
        <div className={styles.headerContainer}>
          <div className={styles.headerContent}>
            <h1>Leaderboard</h1>
            <div className={styles.subtitle}>Top players this season</div>
          </div>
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

        <div className={styles.controls}>
          <div className={styles.col}>
            <h3><FaFilter /> Filter Players</h3>
            <div className={styles.row}>
              <Input
                type="text"
                id="search"
                value={searchQuery}
                onChange={handleSearchChange}
                placeholder="Search by username..."
                icon={<IoIosSearch />}
              />
              <Select
                id="rank"
                value={selectedRank}
                onChange={handleRankChange}
                options={[
                  { value: 'overall', label: 'Overall' },
                  ...availableRanks.map((rank) => ({
                    value: rank.title,
                    label: rank.title
                  }))
                ]}
                placeholder="Filter by rank"
              />
              <Button onClick={handleResetFilters} variant="primary" hoverEffect="shine">
                <IoIosOptions /> Reset
              </Button>
            </div>
          </div>
        </div>

        {userRank && (
          <div className={styles.userRankSection}>
            <h2> Your Ranking</h2>
            <LeaderboardCard
              key={userRank.user_id}
              rank={<FaBullseye />}
              player={userRank.username}
              points={userRank.points}
              winRate={userRank.win_rate}
              matchesPlayed={userRank.matches_played}
              avatar={processAvatar(userRank.avatar)}
              rankTitle={userRank.rank_title}
              rankColor={userRank.rank_color}
            />
          </div>
        )}

        {loading ? (
          <ModuleLoader title="Loading Leaderboard" message="Fetching top players and rankings..." spinnerSize="large" />
        ) : (
          <div className={styles.content}>
            <div className={styles.leaderboardList}>
              <h2>Top Players</h2>
              {renderLeaderboardEntries()}
              
              <div className={styles.pagination}>
                <button 
                  className={styles.paginationButton}
                  onClick={() => handlePageChange(pagination.current_page - 1)}
                  disabled={pagination.current_page === 1}
                >
                  <IoIosArrowBack />
                </button>
                <span className={styles.paginationInfo}>
                  Page {pagination.current_page} of {Math.max(pagination.total_pages, 1)}
                </span>
                <button 
                  className={styles.paginationButton}
                  onClick={() => handlePageChange(pagination.current_page + 1)}
                  disabled={!pagination.has_more_pages}
                >
                  <IoIosArrowForward />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Leaderboard;