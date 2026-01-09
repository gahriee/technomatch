import React, { useState } from 'react';
import PropTypes from 'prop-types';
import { FaCheckCircle, FaTimesCircle, FaEquals } from 'react-icons/fa';
import styles from './MatchItem.module.scss';
import MatchDetailModal from './MatchDetailModal';

const MatchItem = ({ 
  lobby_id,
  user_id,
  points_change,
  submission_count,
  total_score,
  total_alt_attempts,
  per_problem_scores,
  per_testcase_scores,
  finished_at,
  opponent,
  result,
  problem_title,
  match_time,
  problems
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const resultClass = result ? result.toLowerCase() : 'draw';
  
  const matchData = {
    lobby_id,
    user_id,
    points_change,
    submission_count,
    total_score,
    total_alt_attempts,
    per_problem_scores,
    per_testcase_scores,
    finished_at,
    opponent,
    result,
    problem_title,
    match_time,
    problems
  };

  const handleClick = () => {
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
  };
  
  return (
    <>
      <div 
        className={`${styles.matchItem} ${styles[`result_${resultClass}`]} ${styles.clickable}`}
        onClick={handleClick}
      >
        <div className={styles.matchHeader}>
          <div className={styles.matchResult}>
            <div className={`${styles.resultIcon} ${styles[resultClass]}`}>
              {result === 'win' ? (
                <FaCheckCircle />
              ) : result === 'loss' ? (
                <FaTimesCircle />
              ) : (
                <FaEquals />
              )}
            </div>
            <div className={styles.resultText}>
              <span className={styles.resultLabel}>vs {opponent}</span>
              <span className={styles.resultStatus}>{result || 'Draw'}</span>
            </div>
          </div>
        </div>
        
        <div className={styles.matchSummary}>
          <div className={styles.scoreInfo}>
            <span className={styles.scoreLabel}>Score:</span>
            <span className={styles.scoreValue}>{total_score || 0}</span>
          </div>
          
          {points_change !== undefined && (
            <div className={`${styles.pointsChange} ${points_change >= 0 ? styles.pointsUp : styles.pointsDown}`}>
              <span className={styles.pointsLabel}>Points:</span>
              <span className={styles.pointsValue}>
                {points_change > 0 ? '+' : ''}{points_change}
              </span>
            </div>
          )}
        </div>
      </div>

      <MatchDetailModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        matchData={matchData}
      />
    </>
  );
};

MatchItem.propTypes = {
  lobby_id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
  user_id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
  points_change: PropTypes.number,
  submission_count: PropTypes.number,
  total_score: PropTypes.number,
  total_alt_attempts: PropTypes.number,
  per_problem_scores: PropTypes.object,
  per_testcase_scores: PropTypes.object,
  finished_at: PropTypes.string,
  opponent: PropTypes.string.isRequired,
  result: PropTypes.oneOf(['win', 'loss', 'draw']),
  problem_title: PropTypes.string.isRequired,
  match_time: PropTypes.string.isRequired,
  problems: PropTypes.arrayOf(PropTypes.shape({
    id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    title: PropTypes.string,
    difficulty: PropTypes.string,
    testcase_score: PropTypes.number
  }))
};

export default MatchItem; 