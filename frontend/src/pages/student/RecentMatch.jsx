import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaArrowLeft, FaCode, FaTrophy } from 'react-icons/fa';
import { useAuth } from '../../contexts/AuthContext';
import { apiRequest } from '../../utils/apiRequests';
import MatchItem from '../../components/MatchItem';
import ModuleLoader from '../../components/common/ModuleLoader';
import styles from './RecentMatch.module.scss';

const RecentMatch = () => {
  const navigate = useNavigate();
  const { token } = useAuth();
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchRecentMatches = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const headers = { headers: { Authorization: `Bearer ${token}` } };
      const response = await apiRequest('/api/student/recent-matches', {}, 'get', headers);
      
      if (response?.status === 'success' && response?.data) {
        setMatches(response.data);
      } else {
        setError('Failed to fetch recent matches');
      }
    } catch (err) {
      console.error('Error fetching recent matches:', err);
      setError(err.message || 'Failed to fetch recent matches');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchRecentMatches();
    }
  }, [token]);

  const handleBackToDashboard = () => {
    navigate('/dashboard');
  };

  if (loading) {
    return <ModuleLoader title="Loading Recent Matches" message="Fetching your match history..." spinnerSize="large" />;
  }

  if (error) {
    return (
      <div className={styles.container}>
        <div className={styles.errorContainer}>
          <div className={styles.errorContent}>
            <h2>Error Loading Matches</h2>
            <p>{error}</p>
            <button className={styles.retryButton} onClick={fetchRecentMatches}>
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <button className={styles.backButton} onClick={handleBackToDashboard}>
          <FaArrowLeft className={styles.backIcon} />
          Back to Dashboard
        </button>
        <div className={styles.headerContent}>
          <h1 className={styles.title}>Recent Matches</h1>
          <p className={styles.subtitle}>Your latest coding battles and results</p>
        </div>
      </div>

      <div className={styles.content}>
        {matches && matches.length > 0 ? (
          <div className={styles.matchesContainer}>
            <div className={styles.matchesHeader}>
              <h2 className={styles.matchesTitle}>
                <FaTrophy className={styles.trophyIcon} />
                Match History
              </h2>
              <p className={styles.matchesSubtitle}>
                Showing {matches.length} recent matches
              </p>
            </div>
            
            <div className={styles.matchesList}>
              {matches.map((match) => (
                <MatchItem 
                  key={match.lobby_id} 
                  lobby_id={match.lobby_id}
                  user_id={match.user_id}
                  points_change={match.points_change}
                  submission_count={match.submission_count}
                  total_score={match.total_score}
                  total_alt_attempts={match.total_alt_attempts}
                  per_problem_scores={match.per_problem_scores}
                  per_testcase_scores={match.per_testcase_scores}
                  finished_at={match.finished_at}
                  opponent={match.opponent}
                  result={match.result}
                  problem_title={match.problem_title}
                  match_time={match.match_time}
                  problems={match.problems}
                />
              ))}
            </div>
          </div>
        ) : (
          <div className={styles.emptyState}>
            <FaCode className={styles.emptyStateIcon} />
            <h2>No Matches Yet</h2>
            <p>You haven't participated in any ranked matches yet.</p>
            <p>Start a quick match to begin your coding journey!</p>
            <button 
              className={styles.startMatchButton}
              onClick={() => navigate('/competitive')}
            >
              Start Quick Match
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default RecentMatch;
